import { BuyingKnowledgeError } from "./errors";
import type { KnowledgeChunk, KnowledgeChunkEmbedding, KnowledgeVectorHit, KnowledgeVectorIndex } from "./types";

export class InMemoryKnowledgeVectorIndex implements KnowledgeVectorIndex {
  private records: { chunk: KnowledgeChunk; vector: number[]; order: number }[] = [];
  private dimensions = 0;
  async build(input: { chunks: KnowledgeChunk[]; embeddings: KnowledgeChunkEmbedding[] }): Promise<void> {
    if (input.chunks.length !== input.embeddings.length || new Set(input.chunks.map((chunk) => chunk.chunkId)).size !== input.chunks.length || input.chunks.some((chunk, index) => input.embeddings[index]?.chunkId !== chunk.chunkId) || new Set(input.embeddings.map((embedding) => embedding.embeddingId)).size !== input.embeddings.length) throw new BuyingKnowledgeError("KNOWLEDGE_VECTOR_INDEX_INVALID");
    const dimensions = input.embeddings[0]?.dimensions ?? 0; if (!dimensions || input.embeddings.some((item) => item.dimensions !== dimensions || item.vector.length !== dimensions || item.vector.some((value) => !Number.isFinite(value)))) throw new BuyingKnowledgeError("KNOWLEDGE_VECTOR_INDEX_INVALID");
    this.dimensions = dimensions; this.records = input.chunks.map((chunk, order) => ({ chunk, vector: [...input.embeddings[order]!.vector], order }));
  }
  async search(queryVector: number[], options: { topK: number; minimumSimilarity: number }): Promise<KnowledgeVectorHit[]> {
    if (!this.dimensions || queryVector.length !== this.dimensions || queryVector.some((value) => !Number.isFinite(value))) throw new BuyingKnowledgeError("KNOWLEDGE_VECTOR_INDEX_INVALID");
    const queryNorm = Math.sqrt(queryVector.reduce((sum, value) => sum + value * value, 0)); if (!queryNorm) return [];
    const requestedTopK = Number(options.topK); const topK = Number.isFinite(requestedTopK) ? Math.min(10, Math.max(1, Math.trunc(requestedTopK))) : 5; const requestedMinimum = Number(options.minimumSimilarity); const minimum = Number.isFinite(requestedMinimum) ? Math.max(0, requestedMinimum) : 0;
    return this.records.map((record) => { const norm = Math.sqrt(record.vector.reduce((sum, value) => sum + value * value, 0)); const cosine = norm ? record.vector.reduce((sum, value, index) => sum + value * queryVector[index]!, 0) / (norm * queryNorm) : 0; return { record, similarity: Math.max(0, cosine) }; }).filter((item) => item.similarity >= minimum).sort((left, right) => right.similarity - left.similarity || left.record.order - right.record.order).slice(0, topK).map((item, index) => ({ chunk: item.record.chunk, similarity: item.similarity, rank: index + 1 }));
  }
}
