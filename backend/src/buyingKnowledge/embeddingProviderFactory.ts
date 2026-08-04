import { resolveKnowledgeEmbeddingConfiguration } from "../config/env";
import { BuyingKnowledgeError } from "./errors";
import { MockKnowledgeEmbeddingProvider } from "./mockKnowledgeEmbeddingProvider";
import { createGeminiKnowledgeEmbeddingProvider } from "./geminiKnowledgeEmbeddingProvider";
import type { KnowledgeEmbeddingProvider } from "./types";

export function createKnowledgeEmbeddingProvider(explicit?: KnowledgeEmbeddingProvider | null): KnowledgeEmbeddingProvider | null {
  if (explicit !== undefined) return explicit;
  const config = resolveKnowledgeEmbeddingConfiguration();
  if (config.embeddingProvider === "none") return null;
  if (config.embeddingProvider === "mock") return new MockKnowledgeEmbeddingProvider(config.embeddingDimensions, config.embeddingModel);
  if (config.embeddingProvider === "gemini") return createGeminiKnowledgeEmbeddingProvider();
  throw new BuyingKnowledgeError("KNOWLEDGE_EMBEDDING_NOT_CONFIGURED");
}
