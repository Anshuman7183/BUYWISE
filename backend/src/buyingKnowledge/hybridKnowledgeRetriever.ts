import { BuyingKnowledgeError } from "./errors";
import { buildKnowledgeQuery } from "./buildKnowledgeQuery";
import { retrieveKnowledgeLexically } from "./lexicalKnowledgeRetriever";
import type { BuiltKnowledgeQuery, KnowledgeCorpusSnapshot, KnowledgeEmbeddingProvider, KnowledgeHybridWeights, KnowledgeQueryInput, KnowledgeRetrievalHit, KnowledgeRetrievalOptions, KnowledgeVectorIndex } from "./types";

export async function retrieveKnowledgeHybrid(snapshot: KnowledgeCorpusSnapshot, input: KnowledgeQueryInput, provider: KnowledgeEmbeddingProvider, index: KnowledgeVectorIndex, weights: KnowledgeHybridWeights, options: KnowledgeRetrievalOptions = {}, preparedQueryVector?: number[]): Promise<KnowledgeRetrievalHit[]> {
  const query = buildKnowledgeQuery(input); const requestedTopK = Number(options.topK ?? 5); const topK = Number.isFinite(requestedTopK) ? Math.min(10, Math.max(1, Math.trunc(requestedTopK))) : 5; const lexical = retrieveKnowledgeLexically(snapshot, query, options);
  try {
    const queryVector = preparedQueryVector ? [...preparedQueryVector] : (await provider.embed([query.query], { purpose: "retrieval_query" }))[0]; if (!queryVector) throw new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_OUTPUT_INVALID");
    const vector = await index.search(queryVector, { topK, minimumSimilarity: Math.max(0, options.minimumSimilarity ?? 0) }); const lexicalRanks = new Map(lexical.map((hit, index) => [hit.chunk.chunkId, { hit, rank: index + 1 }])); const vectorRanks = new Map(vector.map((hit) => [hit.chunk.chunkId, hit]));
    const all = new Map<string, { chunk: KnowledgeRetrievalHit["chunk"]; lexical?: KnowledgeRetrievalHit; lexicalRank?: number; vectorRank?: number; order: number }>(); snapshot.chunks.forEach((chunk, order) => all.set(chunk.chunkId, { chunk, order }));
    for (const [id, item] of lexicalRanks) { const value = all.get(id)!; value.lexical = item.hit; value.lexicalRank = item.rank; }
    for (const [id, item] of vectorRanks) { const value = all.get(id)!; value.vectorRank = item.rank; }
    return [...all.values()].filter((value) => value.lexicalRank || value.vectorRank).map((value) => ({ ...value, score: (value.lexicalRank ? weights.lexical / (60 + value.lexicalRank) : 0) + (value.vectorRank ? weights.vector / (60 + value.vectorRank) : 0) })).sort((left, right) => right.score - left.score || left.order - right.order).slice(0, topK).map((value) => ({ chunk: value.chunk, score: value.score, matchedTerms: value.lexical?.matchedTerms ?? [] }));
  } catch (error) { if (error instanceof DOMException && error.name === "AbortError") throw error; if (error instanceof BuyingKnowledgeError) throw error; throw new BuyingKnowledgeError("KNOWLEDGE_HYBRID_RETRIEVAL_FAILED"); }
}
