import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { BuyingKnowledgeService } from "./buyingKnowledgeService";
import { buildKnowledgeQuery } from "./buildKnowledgeQuery";
import { chunkKnowledgeCorpus } from "./chunkKnowledgeCorpus";
import { BuyingKnowledgeError } from "./errors";
import { loadKnowledgeCorpus } from "./loadKnowledgeCorpus";
import { normalizeKnowledgeText } from "./normalizeKnowledge";
import { retrieveKnowledgeLexically } from "./lexicalKnowledgeRetriever";
import { MockKnowledgeEmbeddingProvider } from "./mockKnowledgeEmbeddingProvider";
import { KnowledgeEmbeddingCache } from "./knowledgeEmbeddingCache";
import { createKnowledgeEmbeddingId } from "./knowledgeEmbeddingCache";
import { InMemoryKnowledgeVectorIndex } from "./inMemoryKnowledgeVectorIndex";
import { resolveKnowledgeEmbeddingConfiguration, resolveKnowledgeWeights } from "../config/env";
import { GeminiKnowledgeEmbeddingProvider } from "./geminiKnowledgeEmbeddingProvider";
import { KnowledgeCorpusManifestSchema, KnowledgeDocumentSchema } from "./schemas";
import type { KnowledgeCorpusManifest, KnowledgeDocument } from "./types";

const roots: string[] = [];
afterEach(() => { while (roots.length) fs.rmSync(roots.pop()!, { recursive: true, force: true }); });
const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: ["battery life"], constraints: ["portable"] };
const manifest = (files = ["documents/one.json"]): KnowledgeCorpusManifest => ({ schemaVersion: 1, corpusId: "test-corpus", corpusVersion: "1.0.0", title: "Test corpus", description: "Synthetic buying guidance for validation.", defaultLocale: "en-IN", documentFiles: files });
const document = (id = "one", content = "Memory capacity supports multitasking. Missing upgrade information should remain unknown."): KnowledgeDocument => ({ schemaVersion: 1, documentId: id, version: "1.0.0", category: "laptop", title: "Laptop memory guidance", summary: "Stable synthetic guidance.", locale: "en-IN", tags: ["memory", "ram"], source: { type: "buywise_internal", label: "BUYWISE test guidance", url: null }, sections: [{ sectionId: "capacity", heading: "Memory capacity", content, tags: ["memory", "coding"] }] });
function temporaryCorpus(inputManifest = manifest(), documents: Record<string, unknown> = { "documents/one.json": document() }): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "buywise-knowledge-")); roots.push(root); fs.mkdirSync(path.join(root, "documents"), { recursive: true }); fs.writeFileSync(path.join(root, "manifest.json"), JSON.stringify(inputManifest));
  for (const [file, value] of Object.entries(documents)) { const full = path.join(root, file); fs.mkdirSync(path.dirname(full), { recursive: true }); fs.writeFileSync(full, JSON.stringify(value)); }
  return root;
}

describe("buying knowledge schemas and loading", () => {
  it("validates strict manifests and rejects unsafe or duplicate paths", () => {
    expect(KnowledgeCorpusManifestSchema.parse(manifest()).corpusId).toBe("test-corpus");
    expect(KnowledgeCorpusManifestSchema.safeParse({ ...manifest(), extra: true }).success).toBe(false);
    expect(KnowledgeCorpusManifestSchema.safeParse(manifest(["documents/one.json", "documents/one.json"])).success).toBe(false);
    expect(KnowledgeCorpusManifestSchema.safeParse(manifest(["C:/one.json"])).success).toBe(false);
    expect(KnowledgeCorpusManifestSchema.safeParse(manifest(["../one.json"])).success).toBe(false);
  });
  it("validates strict documents, unique IDs and normalized safe text", () => {
    expect(KnowledgeDocumentSchema.parse(document()).documentId).toBe("one");
    expect(KnowledgeDocumentSchema.safeParse({ ...document(), extra: true }).success).toBe(false);
    const duplicateSection = document(); duplicateSection.sections.push({ ...duplicateSection.sections[0]! }); expect(KnowledgeDocumentSchema.safeParse(duplicateSection).success).toBe(false);
    expect(KnowledgeDocumentSchema.safeParse({ ...document(), tags: ["memory", "memory"] }).success).toBe(false);
    expect(KnowledgeDocumentSchema.safeParse({ ...document(), tags: ["Memory"] }).success).toBe(false);
    expect(KnowledgeDocumentSchema.safeParse({ ...document(), sections: [{ ...document().sections[0]!, content: "" }] }).success).toBe(false);
    expect(KnowledgeDocumentSchema.safeParse({ ...document(), summary: "unsafe\u0001text" }).success).toBe(false);
  });
  it("normalizes whitespace and chunks with stable boundaries and IDs", () => {
    expect(normalizeKnowledgeText(" First  sentence.\r\n\r\n Second\tparagraph. ")).toBe("First sentence.\n\nSecond paragraph.");
    const long = Array.from({ length: 18 }, (_, index) => `Sentence ${index} describes memory and coding needs.`).join(" ");
    const first = chunkKnowledgeCorpus(manifest(), [document("one", long)], { targetLength: 300, maximumLength: 380 }); const second = chunkKnowledgeCorpus(manifest(), [document("one", long)], { targetLength: 300, maximumLength: 380 });
    expect(first.map((chunk) => chunk.content)).toEqual(second.map((chunk) => chunk.content)); expect(first.map((chunk) => chunk.chunkId)).toEqual(second.map((chunk) => chunk.chunkId)); expect(new Set(first.map((chunk) => chunk.chunkId)).size).toBe(first.length);
    expect(chunkKnowledgeCorpus(manifest(), [document("one", `${long} Changed.`)])[0]?.chunkId).not.toBe(chunkKnowledgeCorpus(manifest(), [document("one", long)])[0]?.chunkId);
  });
  it("loads declared documents in manifest order and rejects duplicates", () => {
    const root = temporaryCorpus(manifest(["documents/two.json", "documents/one.json"]), { "documents/one.json": document("one"), "documents/two.json": document("two") });
    expect(loadKnowledgeCorpus(root).documents.map((value) => value.documentId)).toEqual(["two", "one"]);
    const duplicateRoot = temporaryCorpus(manifest(["documents/a.json", "documents/b.json"]), { "documents/a.json": document("same"), "documents/b.json": document("same") });
    expect(() => loadKnowledgeCorpus(duplicateRoot)).toThrowError(expect.objectContaining({ code: "KNOWLEDGE_DUPLICATE_DOCUMENT" }));
  });
  it("does not scan undeclared files and rejects duplicate chunk IDs", () => {
    const root = temporaryCorpus(manifest(), { "documents/one.json": document(), "documents/undeclared.json": { invalid: true } }); expect(loadKnowledgeCorpus(root).documents).toHaveLength(1);
    expect(() => loadKnowledgeCorpus(root, { chunker: (value, docs) => { const chunk = chunkKnowledgeCorpus(value, docs)[0]!; return [chunk, chunk]; } })).toThrowError(expect.objectContaining({ code: "KNOWLEDGE_DUPLICATE_CHUNK" }));
  });
  it("returns safe typed loader errors without absolute paths or content", () => {
    const root = temporaryCorpus(manifest(["documents/missing.json"]), {});
    try { loadKnowledgeCorpus(root); throw new Error("expected failure"); } catch (error) { expect(error).toBeInstanceOf(BuyingKnowledgeError); expect(String((error as Error).message)).not.toContain(root); expect(String((error as Error).message)).not.toContain("Memory capacity supports"); }
  });
});

describe("knowledge query and lexical retrieval", () => {
  it("builds deterministic bounded queries from requirements and follow-up text", () => {
    const input = { originalQuery: "Best laptop under 70000 for programming", requirements, followUpQuestion: "Need a good screen, SSD and RAM" }; const copy = structuredClone(input); const built = buildKnowledgeQuery(input);
    expect(built.terms).toEqual(expect.arrayContaining(["laptop", "programming", "coding", "screen", "display", "ssd", "storage", "memory", "ram", "portability"])); expect(built.terms).not.toContain("70000"); expect(input).toEqual(copy); expect(built.terms.length).toBeLessThanOrEqual(64);
  });
  it("weights title and tags, boosts category, and preserves stable ties", () => {
    const baseManifest = manifest(); const docs = [document("title-hit"), { ...document("content-hit"), title: "General guidance", tags: ["capacity"], sections: [{ ...document().sections[0]!, heading: "General notes", content: "Memory is mentioned in content only.", tags: ["capacity"] }] }]; const chunks = chunkKnowledgeCorpus(baseManifest, docs); const snapshot = { manifest: baseManifest, documents: docs, chunks };
    const query = buildKnowledgeQuery({ originalQuery: "memory", requirements: { ...requirements, priorities: [], constraints: [] } }); const hits = retrieveKnowledgeLexically(snapshot, query, { topK: 10, minimumScore: 1 });
    expect(hits[0]?.chunk.documentId).toBe("title-hit"); expect(hits[0]!.score).toBeGreaterThan(hits[1]!.score); expect(hits[0]!.matchedTerms).toContain("memory");
    const tieDocs = [document("first"), document("second")]; const tieSnapshot = { manifest: baseManifest, documents: tieDocs, chunks: chunkKnowledgeCorpus(baseManifest, tieDocs) }; const tieQuery = buildKnowledgeQuery({ originalQuery: "coding", requirements: { ...requirements, priorities: [], constraints: [] } }); const ties = retrieveKnowledgeLexically(tieSnapshot, tieQuery, { topK: 10, minimumScore: 1 }); expect(ties.map((hit) => hit.chunk.documentId)).toEqual(["first", "second"]);
  });
  it("bounds topK, respects thresholds, and returns no irrelevant hits", () => {
    const baseManifest = manifest(); const docs = [document()]; const snapshot = { manifest: baseManifest, documents: docs, chunks: chunkKnowledgeCorpus(baseManifest, docs) };
    const query = buildKnowledgeQuery({ originalQuery: "memory", requirements }); expect(retrieveKnowledgeLexically(snapshot, query, { topK: 0 })).toHaveLength(1); expect(retrieveKnowledgeLexically(snapshot, query, { topK: 50 }).length).toBeLessThanOrEqual(10); expect(retrieveKnowledgeLexically(snapshot, query, { minimumScore: 999 })).toEqual([]);
    expect(retrieveKnowledgeLexically(snapshot, buildKnowledgeQuery({ originalQuery: "headphones microphone", requirements: { ...requirements, category: null, intendedUses: [], priorities: [], constraints: [] } }))).toEqual([]);
  });
});

describe("knowledge service and committed corpus", () => {
  it("loads lazily and reuses one validated snapshot", async () => {
    const baseManifest = manifest(); const docs = [document()]; const snapshot = { manifest: baseManifest, documents: docs, chunks: chunkKnowledgeCorpus(baseManifest, docs) }; let loads = 0; let time = 0;
    const service = new BuyingKnowledgeService({ loader: () => { loads += 1; return snapshot; }, now: () => time++ }); expect(loads).toBe(0);
    await service.retrieve({ originalQuery: "memory", requirements }); await service.retrieve({ originalQuery: "ram", requirements }); expect(loads).toBe(1);
  });
  it("maps unexpected loader failures to safe typed errors", async () => {
    const service = new BuyingKnowledgeService({ loader: () => { throw new Error("sensitive path and content"); } }); await expect(service.retrieve({ originalQuery: "memory", requirements })).rejects.toMatchObject({ code: "KNOWLEDGE_RETRIEVAL_FAILED", message: "KNOWLEDGE_RETRIEVAL_FAILED" });
  });
  it("validates the committed seed corpus and retrieves coding and battery guidance", async () => {
    const root = path.resolve(__dirname, "../../knowledge"); const first = loadKnowledgeCorpus(root); const second = loadKnowledgeCorpus(root);
    expect(first.documents.length).toBeGreaterThanOrEqual(6); expect(new Set(first.documents.map((value) => value.documentId)).size).toBe(first.documents.length); expect(new Set(first.chunks.map((value) => value.chunkId)).size).toBe(first.chunks.length); expect(first.chunks.map((value) => value.chunkId)).toEqual(second.chunks.map((value) => value.chunkId));
    expect(first.documents.every((value) => value.source.type === "buywise_internal" && value.source.url === null)).toBe(true); expect(JSON.stringify(first.documents)).not.toMatch(/lorem|todo|placeholder/i);
    const service = new BuyingKnowledgeService({ corpusRoot: root }); const result = await service.retrieve({ originalQuery: "Best laptop for coding and college with good battery life", requirements }, { topK: 10, minimumScore: 3 });
    expect(result.hits.some((hit) => ["laptop-cpu", "laptop-memory", "laptop-storage", "laptop-coding-college"].includes(hit.chunk.documentId))).toBe(true); expect(result.hits.some((hit) => hit.chunk.documentId === "laptop-battery-portability")).toBe(true);
    expect(result.hits.every((hit) => hit.chunk.source.type === "buywise_internal" && hit.chunk.source.url === null)).toBe(true);
  });
});

describe("deterministic embeddings, vectors, and hybrid retrieval", () => {
  it("produces deterministic normalized vectors with configured dimensions", async () => {
    const provider = new MockKnowledgeEmbeddingProvider(32); const first = await provider.embed(["RAM and memory"], { purpose: "retrieval_document" }); const second = await provider.embed(["ram and memory"], { purpose: "retrieval_document" });
    expect(first).toEqual(second); expect(first[0]).toHaveLength(32); expect(first[0]!.every(Number.isFinite)).toBe(true); expect(Math.sqrt(first[0]!.reduce((sum, value) => sum + value * value, 0))).toBeCloseTo(1);
  });
  it("caches compatible chunk embeddings", async () => {
    let calls = 0; const provider = { identity: new MockKnowledgeEmbeddingProvider(32).identity, embed: async (texts: string[], options: { purpose: "retrieval_document" | "retrieval_query" }) => { calls += 1; return new MockKnowledgeEmbeddingProvider(32).embed(texts, options); } }; const cache = new KnowledgeEmbeddingCache(); const chunks = chunkKnowledgeCorpus(manifest(), [document()]);
    await cache.embedChunks(chunks, provider); await cache.embedChunks(chunks, provider); expect(calls).toBe(1);
  });
  it("creates stable versioned embedding identities", () => {
    const chunk = chunkKnowledgeCorpus(manifest(), [document()])[0]!; const first = new MockKnowledgeEmbeddingProvider(32); const second = new MockKnowledgeEmbeddingProvider(64); const id = createKnowledgeEmbeddingId(chunk, first, "a".repeat(64));
    expect(id).toMatch(/^kemb_[a-f0-9]{24}$/); expect(id).toBe(createKnowledgeEmbeddingId(chunk, first, "a".repeat(64))); expect(id).not.toBe(createKnowledgeEmbeddingId(chunk, second, "a".repeat(64))); expect(id).not.toBe(createKnowledgeEmbeddingId(chunk, first, "b".repeat(64)));
  });
  it("searches cosine vectors deterministically and excludes negative matches", async () => {
    const index = new InMemoryKnowledgeVectorIndex(); const chunks = chunkKnowledgeCorpus(manifest(), [document("one"), document("two")]); const base = new MockKnowledgeEmbeddingProvider(32); const vectors = await base.embed(["memory coding", "battery portability"], { purpose: "retrieval_document" }); await index.build({ chunks, embeddings: chunks.map((chunk, i) => ({ embeddingId: `kemb_${String(i).padStart(24, "0")}`, chunkId: chunk.chunkId, corpusId: chunk.corpusId, corpusVersion: chunk.corpusVersion, documentId: chunk.documentId, documentVersion: chunk.documentVersion, provider: "mock", model: "x", dimensions: 32, implementationVersion: "hash-v1", contentHash: "a".repeat(64), vector: vectors[i]! })) });
    const hits = await index.search(vectors[0]!, { topK: 10, minimumSimilarity: 0 }); expect(hits[0]?.chunk.chunkId).toBe(chunks[0]?.chunkId); expect(hits.every((hit) => hit.similarity >= 0)).toBe(true);
  });
  it("resolves safe configuration defaults and normalized weights", () => {
    expect(resolveKnowledgeEmbeddingConfiguration({}).retrievalMode).toBe("lexical"); expect(resolveKnowledgeEmbeddingConfiguration({ KNOWLEDGE_RETRIEVAL_MODE: "hybrid", KNOWLEDGE_EMBEDDING_PROVIDER: "invalid" }).embeddingProvider).toBe("none"); expect(resolveKnowledgeWeights("2", "2")).toEqual({ lexical: 0.5, vector: 0.5 }); expect(resolveKnowledgeWeights("0", "0")).toEqual({ lexical: 0.6, vector: 0.4 });
  });
  it("uses lexical fallback when hybrid embeddings are unavailable", async () => {
    const service = new BuyingKnowledgeService({ retrievalMode: "hybrid", embeddingProvider: null }); const result = await service.retrieve({ originalQuery: "laptop coding battery", requirements }); expect(result.retrievalMode).toBe("lexical_fallback"); expect(result.warning).toContain("lexical retrieval"); expect(result.hits.length).toBeGreaterThan(0);
  });
  it("builds stable hybrid results lazily and reuses the index", async () => {
    const provider = new MockKnowledgeEmbeddingProvider(32); let calls = 0; const wrapped = { identity: provider.identity, embed: async (texts: string[], options: { purpose: "retrieval_document" | "retrieval_query"; signal?: AbortSignal }) => { calls += 1; return provider.embed(texts, options); } }; const root = path.resolve(__dirname, "../../knowledge"); const service = new BuyingKnowledgeService({ corpusRoot: root, retrievalMode: "hybrid", embeddingProvider: wrapped }); expect(calls).toBe(0); const input = { originalQuery: "Best laptop for coding and college with good battery life", requirements }; const first = await service.retrieve(input); const second = await service.retrieve(input); expect(first.retrievalMode).toBe("hybrid"); expect(first.hits.length).toBeGreaterThan(0); expect(second.hits.map((hit) => hit.chunk.chunkId)).toEqual(first.hits.map((hit) => hit.chunk.chunkId)); expect(calls).toBe(3);
  });
});

describe("Gemini knowledge embeddings", () => {
  const provider = (response: { embeddings?: Array<{ values?: number[] }> }, requests: Array<Record<string, unknown>>) => new GeminiKnowledgeEmbeddingProvider({ apiKey: "test-only", model: "gemini-embedding-001", dimensions: 3, timeoutMs: 100 }, () => ({ embedContent: async (request) => { requests.push(request); return response; } }));
  it("maps document and query purposes and normalizes SDK vectors without mutation", async () => {
    const requests: Array<Record<string, unknown>> = []; const values = [3, 0, 4]; const gemini = provider({ embeddings: [{ values }] }, requests); const result = await gemini.embed(["fictional guidance"], { purpose: "retrieval_document" }); await gemini.embed(["fictional query"], { purpose: "retrieval_query" });
    expect(result[0]).toEqual([0.6, 0, 0.8]); expect(values).toEqual([3, 0, 4]); expect((requests[0]!.config as Record<string, unknown>).taskType).toBe("RETRIEVAL_DOCUMENT"); expect((requests[1]!.config as Record<string, unknown>).taskType).toBe("RETRIEVAL_QUERY"); expect(requests[0]!.model).toBe("gemini-embedding-001"); expect((requests[0]!.config as Record<string, unknown>).outputDimensionality).toBe(3);
  });
  it("rejects missing, wrong-sized, non-finite, and zero vectors", async () => {
    for (const response of [{ embeddings: [] }, { embeddings: [{ values: [1, 2] }] }, { embeddings: [{ values: [1, Number.NaN, 2] }] }, { embeddings: [{ values: [0, 0, 0] }] }]) { const gemini = provider(response, []); await expect(gemini.embed(["text"], { purpose: "retrieval_query" })).rejects.toMatchObject({ safeCode: "GEMINI_EMBEDDING_OUTPUT_INVALID", failureStage: "response_validation" }); }
  });
  it("gates key and preserves safe timeout and cancellation errors", async () => {
    const missing = new GeminiKnowledgeEmbeddingProvider({ model: "gemini-embedding-001", dimensions: 3 }, () => { throw new Error("must not construct"); }); await expect(missing.embed(["text"], { purpose: "retrieval_query" })).rejects.toMatchObject({ safeCode: "KNOWLEDGE_EMBEDDING_NOT_CONFIGURED", failureStage: "configuration" });
    const slow = new GeminiKnowledgeEmbeddingProvider({ apiKey: "test-only", model: "gemini-embedding-001", dimensions: 3, timeoutMs: 1 }, () => ({ embedContent: () => new Promise(() => undefined) })); await expect(slow.embed(["text"], { purpose: "retrieval_query" })).rejects.toMatchObject({ safeCode: "GEMINI_EMBEDDING_TIMEOUT", failureStage: "request" });
    const controller = new AbortController(); controller.abort(); const cancellable = provider({ embeddings: [{ values: [1, 0, 0] }] }, []); await expect(cancellable.embed(["text"], { purpose: "retrieval_query", signal: controller.signal })).rejects.toMatchObject({ name: "AbortError" });
  });
});
