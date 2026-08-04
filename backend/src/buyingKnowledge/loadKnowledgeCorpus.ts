import fs from "node:fs";
import path from "node:path";
import { BuyingKnowledgeError } from "./errors";
import { KnowledgeCorpusManifestSchema, KnowledgeDocumentSchema } from "./schemas";
import { chunkKnowledgeCorpus } from "./chunkKnowledgeCorpus";
import type { KnowledgeChunk, KnowledgeCorpusSnapshot, KnowledgeDocument } from "./types";

type CorpusLoaderOptions = { chunker?: typeof chunkKnowledgeCorpus };
function parseJson(filePath: string, code: "KNOWLEDGE_MANIFEST_INVALID" | "KNOWLEDGE_DOCUMENT_INVALID", reference: string): unknown {
  try { return JSON.parse(fs.readFileSync(filePath, "utf8")); }
  catch (error) { if ((error as NodeJS.ErrnoException).code === "ENOENT") throw new BuyingKnowledgeError("KNOWLEDGE_CORPUS_NOT_FOUND", reference); throw new BuyingKnowledgeError(code, reference); }
}
function safeDocumentPath(root: string, declared: string): string {
  const full = path.resolve(root, declared); const relative = path.relative(root, full);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) throw new BuyingKnowledgeError("KNOWLEDGE_PATH_INVALID", declared);
  return full;
}
function freezeDeep<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) { Object.freeze(value); for (const child of Object.values(value as Record<string, unknown>)) freezeDeep(child); }
  return value;
}

export function loadKnowledgeCorpus(corpusRoot: string, options: CorpusLoaderOptions = {}): KnowledgeCorpusSnapshot {
  const root = path.resolve(corpusRoot); const manifestRaw = parseJson(path.join(root, "manifest.json"), "KNOWLEDGE_MANIFEST_INVALID", "manifest.json");
  const manifestParsed = KnowledgeCorpusManifestSchema.safeParse(manifestRaw);
  if (!manifestParsed.success) throw new BuyingKnowledgeError("KNOWLEDGE_MANIFEST_INVALID", "manifest.json");
  const manifest = manifestParsed.data; const documents: KnowledgeDocument[] = []; const documentIds = new Set<string>();
  for (const declared of manifest.documentFiles) {
    const raw = parseJson(safeDocumentPath(root, declared), "KNOWLEDGE_DOCUMENT_INVALID", declared);
    const parsed = KnowledgeDocumentSchema.safeParse(raw);
    if (!parsed.success) throw new BuyingKnowledgeError("KNOWLEDGE_DOCUMENT_INVALID", declared);
    if (documentIds.has(parsed.data.documentId)) throw new BuyingKnowledgeError("KNOWLEDGE_DUPLICATE_DOCUMENT", parsed.data.documentId);
    documentIds.add(parsed.data.documentId); documents.push(parsed.data);
  }
  let chunks: KnowledgeChunk[];
  try { chunks = (options.chunker ?? chunkKnowledgeCorpus)(manifest, documents); } catch (error) { if (error instanceof BuyingKnowledgeError) throw error; throw new BuyingKnowledgeError("KNOWLEDGE_DOCUMENT_INVALID"); }
  const chunkIds = new Set<string>();
  for (const chunk of chunks) { if (chunkIds.has(chunk.chunkId)) throw new BuyingKnowledgeError("KNOWLEDGE_DUPLICATE_CHUNK", chunk.chunkId); chunkIds.add(chunk.chunkId); }
  return freezeDeep({ manifest: { ...manifest, documentFiles: [...manifest.documentFiles] }, documents: documents.map((document) => ({ ...document, tags: [...document.tags], source: { ...document.source }, sections: document.sections.map((section) => ({ ...section, tags: [...section.tags] })) })), chunks: chunks.map((chunk) => ({ ...chunk, tags: [...chunk.tags], source: { ...chunk.source } })) });
}
