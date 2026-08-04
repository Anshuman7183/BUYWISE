import { createHash } from "node:crypto";
import { BuyingKnowledgeError } from "./errors";
import { KnowledgeChunkEmbeddingSchema } from "./schemas";
import type { KnowledgeChunk, KnowledgeChunkEmbedding, KnowledgeEmbeddingProvider } from "./types";

function hashContent(content: string): string { return createHash("sha256").update(content.trim().replace(/\s+/g, " ")).digest("hex"); }
export function createKnowledgeEmbeddingId(chunk: KnowledgeChunk, provider: KnowledgeEmbeddingProvider, contentHash: string): string { return `kemb_${createHash("sha256").update([chunk.chunkId, chunk.corpusId, chunk.corpusVersion, chunk.documentVersion, provider.identity.provider, provider.identity.model, provider.identity.dimensions, provider.identity.implementationVersion, provider.identity.purposeConfiguration ?? "retrieval_document-v1", contentHash].join("\n")).digest("hex").slice(0, 24)}`; }

export class KnowledgeEmbeddingCache {
  private readonly values = new Map<string, KnowledgeChunkEmbedding>();
  async embedChunks(chunks: KnowledgeChunk[], provider: KnowledgeEmbeddingProvider, signal?: AbortSignal): Promise<KnowledgeChunkEmbedding[]> {
    const results: KnowledgeChunkEmbedding[] = []; const missing: { chunk: KnowledgeChunk; key: string; hash: string }[] = [];
    for (const chunk of chunks) { const hash = hashContent(chunk.content); const key = `${chunk.chunkId}|${provider.identity.provider}|${provider.identity.model}|${provider.identity.dimensions}|${provider.identity.implementationVersion}|${hash}`; const cached = this.values.get(key); if (cached) results.push(cached); else missing.push({ chunk, key, hash }); }
    if (missing.length) {
      let vectors: number[][]; try { vectors = await provider.embed(missing.map((item) => `${item.chunk.title}\n${item.chunk.heading}\n${item.chunk.content}\n${item.chunk.tags.join(" ")}`), signal ? { purpose: "retrieval_document", signal } : { purpose: "retrieval_document" }); } catch (error) { if (error instanceof DOMException && error.name === "AbortError") throw error; if (error instanceof BuyingKnowledgeError) throw error; throw new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_FAILED"); }
      if (vectors.length !== missing.length || vectors.some((vector) => vector.length !== provider.identity.dimensions || vector.some((value) => !Number.isFinite(value)))) throw new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_OUTPUT_INVALID");
      const created = missing.map((item, index) => KnowledgeChunkEmbeddingSchema.parse({ embeddingId: createKnowledgeEmbeddingId(item.chunk, provider, item.hash), chunkId: item.chunk.chunkId, corpusId: item.chunk.corpusId, corpusVersion: item.chunk.corpusVersion, documentId: item.chunk.documentId, documentVersion: item.chunk.documentVersion, provider: provider.identity.provider, model: provider.identity.model, dimensions: provider.identity.dimensions, implementationVersion: provider.identity.implementationVersion, contentHash: item.hash, vector: [...vectors[index]!]}));
      for (let index = 0; index < created.length; index += 1) this.values.set(missing[index]!.key, created[index]!); results.push(...created);
    }
    const byId = new Map(results.map((value) => [value.chunkId, value])); return chunks.map((chunk) => ({ ...byId.get(chunk.chunkId)!, vector: [...byId.get(chunk.chunkId)!.vector] }));
  }
}
