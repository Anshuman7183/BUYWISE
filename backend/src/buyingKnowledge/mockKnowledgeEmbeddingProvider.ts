import { createHash } from "node:crypto";
import { BuyingKnowledgeError } from "./errors";
import { knowledgeTokens, normalizeKnowledgeTerm } from "./normalizeKnowledge";
import type { KnowledgeEmbeddingProvider, KnowledgeEmbeddingIdentity, KnowledgeEmbeddingPurpose } from "./types";

export class MockKnowledgeEmbeddingProvider implements KnowledgeEmbeddingProvider {
  readonly identity: KnowledgeEmbeddingIdentity & { purposeConfiguration: string };
  constructor(dimensions = 96, model = "buywise-hash-v1") { this.identity = { provider: "mock", model, dimensions, implementationVersion: "hash-v1", purposeConfiguration: "retrieval_document-v1" }; }
  async embed(texts: string[], options: { purpose: KnowledgeEmbeddingPurpose; signal?: AbortSignal }): Promise<number[][]> {
    if (texts.length > 64 || texts.some((text) => typeof text !== "string" || !text.trim() || text.length > 4000)) throw new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_INPUT_INVALID");
    if (options.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    return texts.map((text) => {
      const vector = new Array<number>(this.identity.dimensions).fill(0); const synonymMap: Record<string, string[]> = { ram: ["memory"], memory: ["ram"], ssd: ["storage"], storage: ["ssd"], screen: ["display"], display: ["screen"], programming: ["coding", "development"], coding: ["programming", "development"], development: ["coding", "programming"], battery: ["portability"], portability: ["battery"], graphics: ["gpu"], gpu: ["graphics"] }; const baseTerms = knowledgeTokens(normalizeKnowledgeTerm(text)); const terms = [...baseTerms, ...baseTerms.flatMap((term) => synonymMap[term] ?? [])];
      for (const term of terms) { const digest = createHash("sha256").update(term).digest(); const index = digest.readUInt32BE(0) % vector.length; const sign = digest[4]! % 2 === 0 ? 1 : -1; vector[index] = (vector[index] ?? 0) + sign * (1 + (digest[5]! / 255)); }
      const norm = Math.sqrt(vector.reduce((sum, value) => sum + value * value, 0)); return norm ? vector.map((value) => value / norm) : vector;
    });
  }
}
