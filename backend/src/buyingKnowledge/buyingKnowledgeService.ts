import path from "node:path";
import { BuyingKnowledgeError } from "./errors";
import { buildKnowledgeQuery } from "./buildKnowledgeQuery";
import { createKnowledgeEmbeddingProvider } from "./embeddingProviderFactory";
import { KnowledgeEmbeddingCache } from "./knowledgeEmbeddingCache";
import { InMemoryKnowledgeVectorIndex } from "./inMemoryKnowledgeVectorIndex";
import { retrieveKnowledgeHybrid } from "./hybridKnowledgeRetriever";
import { loadKnowledgeCorpus } from "./loadKnowledgeCorpus";
import { retrieveKnowledgeLexically } from "./lexicalKnowledgeRetriever";
import { KnowledgeRetrievalResultSchema } from "./schemas";
import { resolveKnowledgeEmbeddingConfiguration } from "../config/env";
import type { KnowledgeCorpusSnapshot, KnowledgeEmbeddingProvider, KnowledgeQueryInput, KnowledgeRetrievalOptions, KnowledgeRetrievalResult, KnowledgeVectorIndex } from "./types";

export type BuyingKnowledgeServiceDependencies = {
  corpusRoot?: string;
  loader?: (root: string) => KnowledgeCorpusSnapshot | Promise<KnowledgeCorpusSnapshot>;
  now?: () => number;
  embeddingProvider?: KnowledgeEmbeddingProvider | null;
  vectorIndex?: KnowledgeVectorIndex;
  embeddingCache?: KnowledgeEmbeddingCache;
  retrievalMode?: "lexical" | "hybrid";
  hybridWeights?: { lexical: number; vector: number };
};

export class BuyingKnowledgeService {
  private readonly root: string;
  private readonly loader: (root: string) => KnowledgeCorpusSnapshot | Promise<KnowledgeCorpusSnapshot>;
  private readonly now: () => number;
  private readonly retrievalMode: "lexical" | "hybrid";
  private readonly provider: KnowledgeEmbeddingProvider | null;
  private readonly vectorIndex: KnowledgeVectorIndex;
  private readonly embeddingCache: KnowledgeEmbeddingCache;
  private readonly hybridWeights: { lexical: number; vector: number };
  private snapshotPromise: Promise<KnowledgeCorpusSnapshot> | null = null;
  private vectorPromise: Promise<void> | null = null;

  constructor(dependencies: BuyingKnowledgeServiceDependencies = {}) {
    this.root = dependencies.corpusRoot ?? path.resolve(__dirname, "../../knowledge");
    this.loader = dependencies.loader ?? loadKnowledgeCorpus;
    this.now = dependencies.now ?? (() => Date.now());
    const configuration = resolveKnowledgeEmbeddingConfiguration(); this.retrievalMode = dependencies.retrievalMode ?? configuration.retrievalMode; this.provider = this.retrievalMode === "hybrid" ? createKnowledgeEmbeddingProvider(dependencies.embeddingProvider) : null; this.vectorIndex = dependencies.vectorIndex ?? new InMemoryKnowledgeVectorIndex(); this.embeddingCache = dependencies.embeddingCache ?? new KnowledgeEmbeddingCache(); this.hybridWeights = dependencies.hybridWeights ?? configuration.hybridWeights;
  }

  private ensureVectorIndex(snapshot: KnowledgeCorpusSnapshot): Promise<void> {
    if (!this.provider) return Promise.reject(new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_NOT_CONFIGURED"));
    if (!this.vectorPromise) this.vectorPromise = this.embeddingCache.embedChunks(snapshot.chunks, this.provider).then((embeddings) => this.vectorIndex.build({ chunks: snapshot.chunks, embeddings })).catch((error) => { this.vectorPromise = null; throw error; });
    return this.vectorPromise;
  }

  private snapshot(): Promise<KnowledgeCorpusSnapshot> {
    if (!this.snapshotPromise) this.snapshotPromise = Promise.resolve().then(() => this.loader(this.root)).catch((error) => { this.snapshotPromise = null; throw error; });
    return this.snapshotPromise;
  }

  async retrieve(input: KnowledgeQueryInput, options: KnowledgeRetrievalOptions = {}): Promise<KnowledgeRetrievalResult> {
    const started = this.now();
    try {
      const snapshot = await this.snapshot(); const query = buildKnowledgeQuery(input);
      if (this.retrievalMode === "lexical") return KnowledgeRetrievalResultSchema.parse({ query: query.query, hits: retrieveKnowledgeLexically(snapshot, query, options), corpusId: snapshot.manifest.corpusId, corpusVersion: snapshot.manifest.corpusVersion, warning: null, retrievalMode: "lexical", embeddingProvider: null, durationMs: Math.max(0, this.now() - started) });
      if (!this.provider) return KnowledgeRetrievalResultSchema.parse({ query: query.query, hits: retrieveKnowledgeLexically(snapshot, query, options), corpusId: snapshot.manifest.corpusId, corpusVersion: snapshot.manifest.corpusVersion, warning: "Hybrid retrieval is unavailable; lexical retrieval was used.", retrievalMode: "lexical_fallback", embeddingProvider: null, durationMs: Math.max(0, this.now() - started) });
      try { await this.ensureVectorIndex(snapshot); const hits = await retrieveKnowledgeHybrid(snapshot, input, this.provider, this.vectorIndex, this.hybridWeights, options); return KnowledgeRetrievalResultSchema.parse({ query: query.query, hits, corpusId: snapshot.manifest.corpusId, corpusVersion: snapshot.manifest.corpusVersion, warning: null, retrievalMode: "hybrid", embeddingProvider: this.provider.identity.provider, durationMs: Math.max(0, this.now() - started) }); }
      catch (error) { if (error instanceof DOMException && error.name === "AbortError") throw error; return KnowledgeRetrievalResultSchema.parse({ query: query.query, hits: retrieveKnowledgeLexically(snapshot, query, options), corpusId: snapshot.manifest.corpusId, corpusVersion: snapshot.manifest.corpusVersion, warning: "Hybrid retrieval failed; lexical retrieval was used.", retrievalMode: "lexical_fallback", embeddingProvider: this.provider.identity.provider, durationMs: Math.max(0, this.now() - started) }); }
    } catch (error) {
      if (error instanceof BuyingKnowledgeError) throw error;
      throw new BuyingKnowledgeError("KNOWLEDGE_RETRIEVAL_FAILED");
    }
  }
}
