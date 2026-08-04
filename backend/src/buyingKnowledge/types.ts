import type { ParsedRequirements } from "@buywise/contracts";

export type KnowledgeCorpusManifest = { schemaVersion: 1; corpusId: string; corpusVersion: string; title: string; description: string; defaultLocale: "en-IN"; documentFiles: string[] };
export type KnowledgeSource = { type: "buywise_internal"; label: string; url: null };
export type KnowledgeSection = { sectionId: string; heading: string; content: string; tags: string[] };
export type KnowledgeDocument = { schemaVersion: 1; documentId: string; version: string; category: string; title: string; summary: string; locale: "en-IN"; tags: string[]; source: KnowledgeSource; sections: KnowledgeSection[] };
export type KnowledgeChunk = { chunkId: string; corpusId: string; corpusVersion: string; documentId: string; documentVersion: string; category: string; title: string; sectionId: string; heading: string; content: string; tags: string[]; source: KnowledgeSource };
export type KnowledgeCorpusSnapshot = { manifest: KnowledgeCorpusManifest; documents: KnowledgeDocument[]; chunks: KnowledgeChunk[] };
export type KnowledgeQueryInput = { originalQuery: string; requirements: ParsedRequirements; followUpQuestion?: string | null; category?: string | null };
export type BuiltKnowledgeQuery = { query: string; terms: string[]; category: string | null; useCaseTerms: string[] };
export type KnowledgeRetrievalHit = { chunk: KnowledgeChunk; score: number; matchedTerms: string[] };
export type KnowledgeRetrievalMode = "lexical" | "hybrid" | "lexical_fallback";
export type KnowledgeRetrievalOptions = { topK?: number; minimumScore?: number; minimumSimilarity?: number };
export type KnowledgeEmbeddingIdentity = { provider: string; model: string; dimensions: number; implementationVersion: string };
export type KnowledgeEmbeddingPurpose = "retrieval_document" | "retrieval_query";
export interface KnowledgeEmbeddingProvider { readonly identity: KnowledgeEmbeddingIdentity & { purposeConfiguration?: string | undefined }; embed(texts: string[], options: { purpose: KnowledgeEmbeddingPurpose; signal?: AbortSignal }): Promise<number[][]>; }
export type KnowledgeChunkEmbedding = { embeddingId: string; chunkId: string; corpusId: string; corpusVersion: string; documentId: string; documentVersion: string; provider: string; model: string; dimensions: number; implementationVersion: string; contentHash: string; vector: number[] };
export type KnowledgeVectorHit = { chunk: KnowledgeChunk; similarity: number; rank: number };
export interface KnowledgeVectorIndex { build(input: { chunks: KnowledgeChunk[]; embeddings: KnowledgeChunkEmbedding[] }): Promise<void>; search(queryVector: number[], options: { topK: number; minimumSimilarity: number }): Promise<KnowledgeVectorHit[]>; }
export type KnowledgeHybridWeights = { lexical: number; vector: number };
export type KnowledgeEmbeddingProviderName = "none" | "mock" | "gemini";
export type KnowledgeRetrievalConfiguration = { retrievalMode: "lexical" | "hybrid"; embeddingProvider: KnowledgeEmbeddingProviderName; embeddingModel: string; embeddingDimensions: number; hybridWeights: KnowledgeHybridWeights };
export type KnowledgeRetrievalResult = KnowledgeRetrievalResultBase & { retrievalMode?: KnowledgeRetrievalMode | undefined; embeddingProvider?: string | null | undefined };
type KnowledgeRetrievalResultBase = { query: string; hits: KnowledgeRetrievalHit[]; corpusId: string; corpusVersion: string; warning: string | null; durationMs: number };
