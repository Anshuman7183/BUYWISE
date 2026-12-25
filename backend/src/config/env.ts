import dotenv from "dotenv";
import fs from "node:fs";
import path from "node:path";

export type BackendEnvironment = Record<string, string | undefined>;

export function mergeBackendEnvironment(rootValues: BackendEnvironment, backendValues: BackendEnvironment, processValues: BackendEnvironment): BackendEnvironment {
  return { ...rootValues, ...backendValues, ...processValues };
}

/**
 * Load configuration with deterministic precedence. The backend file wins over
 * the repository-root fallback, while already supplied process variables win
 * over both. Values are only assigned when absent from the target environment.
 */
export function loadBackendEnvironment(target: BackendEnvironment = process.env): void {
  const backendPath = path.resolve(__dirname, "../../.env");
  const rootPath = path.resolve(__dirname, "../../../.env");
  const read = (filePath: string): Record<string, string> => {
    try { return dotenv.parse(fs.readFileSync(filePath)); }
    catch { return {}; }
  };
  const merged = mergeBackendEnvironment(read(rootPath), read(backendPath), {});
  for (const [key, value] of Object.entries(merged)) if (target[key] === undefined) target[key] = value;
}

export type SafeAdvisorMemoryConfiguration = {
  memoryProvider: AdvisorMemoryProvider;
  redisUrlConfigured: boolean;
  sessionTtlSeconds: number;
  connectTimeoutMs: number;
};

export function resolveAdvisorMemoryConfiguration(values: BackendEnvironment = process.env): SafeAdvisorMemoryConfiguration {
  return {
    memoryProvider: resolveAdvisorMemoryProvider(values.ADVISOR_MEMORY_PROVIDER),
    redisUrlConfigured: Boolean(values.REDIS_URL?.trim()),
    sessionTtlSeconds: parseBoundedInteger(values.ADVISOR_SESSION_TTL_SECONDS, 1800, 300, 86400),
    connectTimeoutMs: parseBoundedInteger(values.REDIS_CONNECT_TIMEOUT_MS, 3000, 250, 30000)
  };
}

loadBackendEnvironment();

export type ConfiguredLLMProvider = "gemini" | "ollama" | "mock";
export type ProductSourceProvider = "mock" | "shopify_catalog" | "google_shopping" | "amazon";
/** Current free-tier model; override with GEMINI_MODEL. */
export const DEFAULT_GEMINI_MODEL = "gemini-3.5-flash-lite";
export type AdvisorMemoryProvider = "none" | "redis";
export type KnowledgeRetrievalMode = "lexical" | "hybrid";
export type KnowledgeEmbeddingProvider = "none" | "mock" | "gemini";

export function parseProductSourceProviders(value: string | undefined, legacyValue?: string): { providers: ProductSourceProvider[]; warnings: string[] } {
  const configured = value?.trim() || legacyValue?.trim() || "mock";
  const warnings: string[] = [];
  const providers: ProductSourceProvider[] = [];
  for (const entry of configured.split(",").map((item) => item.trim()).filter(Boolean)) {
    if (entry !== "mock" && entry !== "shopify_catalog" && entry !== "google_shopping" && entry !== "amazon") { warnings.push(`Unsupported product source '${entry}' was ignored.`); continue; }
    if (!providers.includes(entry)) providers.push(entry);
  }
  if (providers.length === 0) providers.push("mock");
  return { providers, warnings };
}

export function resolveLLMProvider(primaryValue?: string, legacyValue?: string): ConfiguredLLMProvider {
  const value = (primaryValue?.trim() || legacyValue?.trim() || "mock").toLowerCase();
  return value === "gemini" || value === "ollama" || value === "mock" ? value : "mock";
}

export function resolveAdvisorMemoryProvider(value?: string): AdvisorMemoryProvider {
  return value?.trim().toLowerCase() === "redis" ? "redis" : "none";
}

export function resolveKnowledgeRetrievalMode(value?: string): KnowledgeRetrievalMode { return value?.trim().toLowerCase() === "hybrid" ? "hybrid" : "lexical"; }
export function resolveKnowledgeEmbeddingProvider(value?: string): KnowledgeEmbeddingProvider { const normalized = value?.trim().toLowerCase(); return normalized === "mock" || normalized === "gemini" ? normalized : "none"; }
export function resolveKnowledgeWeights(lexicalValue?: string, vectorValue?: string): { lexical: number; vector: number } {
  const lexical = Number(lexicalValue); const vector = Number(vectorValue); const sum = lexical + vector;
  if (!Number.isFinite(lexical) || !Number.isFinite(vector) || lexical < 0 || vector < 0 || sum <= 0) return { lexical: 0.6, vector: 0.4 };
  return { lexical: lexical / sum, vector: vector / sum };
}
export function resolveKnowledgeEmbeddingConfiguration(values: BackendEnvironment = process.env) {
  return { retrievalMode: resolveKnowledgeRetrievalMode(values.KNOWLEDGE_RETRIEVAL_MODE), embeddingProvider: resolveKnowledgeEmbeddingProvider(values.KNOWLEDGE_EMBEDDING_PROVIDER), embeddingModel: values.KNOWLEDGE_EMBEDDING_MODEL?.trim() || "gemini-embedding-001", embeddingDimensions: parseBoundedInteger(values.KNOWLEDGE_EMBEDDING_DIMENSIONS, 768, 32, 2048), embeddingTimeoutMs: parseBoundedInteger(values.KNOWLEDGE_EMBEDDING_TIMEOUT_MS, 15000, 1000, 60000), hybridWeights: resolveKnowledgeWeights(values.KNOWLEDGE_HYBRID_LEXICAL_WEIGHT, values.KNOWLEDGE_HYBRID_VECTOR_WEIGHT) } as const;
}

export function parseBoundedInteger(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

export const env = {
  SERP_API_KEY: process.env.SERP_API_KEY,
  SERP_API_KEY_CONFIGURED: Boolean(process.env.SERP_API_KEY?.trim()),
  SUPABASE_URL: process.env.SUPABASE_URL,
  SUPABASE_KEY: process.env.SUPABASE_KEY,
  LLM_PROVIDER: resolveLLMProvider(process.env.LLM_PROVIDER),
  // With a Gemini key and no explicit choice, Gemini reads the request.
  REQUIREMENT_LLM_PROVIDER: resolveLLMProvider(process.env.REQUIREMENT_LLM_PROVIDER, process.env.LLM_PROVIDER?.trim() || (process.env.GEMINI_API_KEY?.trim() ? "gemini" : undefined)),
  EXPLANATION_LLM_PROVIDER: resolveLLMProvider(process.env.EXPLANATION_LLM_PROVIDER, process.env.LLM_PROVIDER),
  ADVISOR_LLM_PROVIDER: resolveLLMProvider(process.env.ADVISOR_LLM_PROVIDER, process.env.LLM_PROVIDER),
  ADVISOR_MEMORY_PROVIDER: resolveAdvisorMemoryProvider(process.env.ADVISOR_MEMORY_PROVIDER),
  REDIS_URL: process.env.REDIS_URL,
  ADVISOR_SESSION_TTL_SECONDS: parseBoundedInteger(process.env.ADVISOR_SESSION_TTL_SECONDS, 1800, 300, 86400),
  REDIS_CONNECT_TIMEOUT_MS: parseBoundedInteger(process.env.REDIS_CONNECT_TIMEOUT_MS, 3000, 250, 30000),
  KNOWLEDGE_RETRIEVAL_MODE: resolveKnowledgeRetrievalMode(process.env.KNOWLEDGE_RETRIEVAL_MODE),
  KNOWLEDGE_EMBEDDING_PROVIDER: resolveKnowledgeEmbeddingProvider(process.env.KNOWLEDGE_EMBEDDING_PROVIDER),
  KNOWLEDGE_EMBEDDING_MODEL: process.env.KNOWLEDGE_EMBEDDING_MODEL?.trim() || "gemini-embedding-001",
  KNOWLEDGE_EMBEDDING_DIMENSIONS: parseBoundedInteger(process.env.KNOWLEDGE_EMBEDDING_DIMENSIONS, 768, 32, 2048),
  KNOWLEDGE_EMBEDDING_TIMEOUT_MS: parseBoundedInteger(process.env.KNOWLEDGE_EMBEDDING_TIMEOUT_MS, 15000, 1000, 60000),
  KNOWLEDGE_HYBRID_WEIGHTS: resolveKnowledgeWeights(process.env.KNOWLEDGE_HYBRID_LEXICAL_WEIGHT, process.env.KNOWLEDGE_HYBRID_VECTOR_WEIGHT),
  GEMINI_API_KEY: process.env.GEMINI_API_KEY,
  GEMINI_MODEL: process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL,
  OLLAMA_BASE_URL: process.env.OLLAMA_BASE_URL || "http://localhost:11434",
  OLLAMA_MODEL: process.env.OLLAMA_MODEL,
  PRODUCT_SOURCE_PROVIDER: ["shopify_catalog", "google_shopping", "amazon"].includes(process.env.PRODUCT_SOURCE_PROVIDER ?? "") ? process.env.PRODUCT_SOURCE_PROVIDER as "shopify_catalog" | "google_shopping" | "amazon" : "mock" as const,
  PRODUCT_SOURCE_PROVIDERS: parseProductSourceProviders(process.env.PRODUCT_SOURCE_PROVIDERS, process.env.PRODUCT_SOURCE_PROVIDER).providers,
  PRODUCT_SOURCE_CONFIGURATION_WARNINGS: parseProductSourceProviders(process.env.PRODUCT_SOURCE_PROVIDERS, process.env.PRODUCT_SOURCE_PROVIDER).warnings,
  PRODUCT_SOURCE_TIMEOUT_MS: Number.parseInt(process.env.PRODUCT_SOURCE_TIMEOUT_MS || "15000", 10) || 15000,
  SHOPIFY_AGENT_PROFILE_URL: process.env.SHOPIFY_AGENT_PROFILE_URL?.trim(),
  SHOPIFY_CLIENT_ID: process.env.SHOPIFY_CLIENT_ID?.trim(),
  SHOPIFY_CLIENT_SECRET: process.env.SHOPIFY_CLIENT_SECRET?.trim(),
  SHOPIFY_CATALOG_TIMEOUT_MS: parseBoundedInteger(process.env.SHOPIFY_CATALOG_TIMEOUT_MS, 12000, 1000, 30000),
  SERPAPI_TIMEOUT_MS: Number.parseInt(process.env.SERPAPI_TIMEOUT_MS || "12000", 10) || 12000
};
