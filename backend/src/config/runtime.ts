import { z } from "zod";
import type { BackendEnvironment, ConfiguredLLMProvider, KnowledgeEmbeddingProvider, KnowledgeRetrievalMode, ProductSourceProvider } from "./env";

const providerSchema = z.enum(["gemini", "ollama", "mock"]);
const productProviderSchema = z.enum(["mock", "shopify_catalog", "google_shopping", "amazon"]);
const embeddingProviderSchema = z.enum(["none", "mock", "gemini"]);
const retrievalModeSchema = z.enum(["lexical", "hybrid"]);
const originSchema = z.string().trim().url().transform((value, context) => {
  const origin = new URL(value);
  if (origin.pathname !== "/" || origin.search || origin.hash) {
    context.addIssue({ code: "custom", message: "Origin must not include a path, query, or hash." });
    return z.NEVER;
  }
  return origin.origin;
});

export type RuntimeConfiguration = {
  nodeEnv: "development" | "test" | "production";
  host: string;
  port: number;
  corsAllowedOrigins: string[];
  trustProxy: boolean | number;
  requestBodyLimit: string;
  productSourceProviders: ProductSourceProvider[];
  requirementLlmProvider: ConfiguredLLMProvider;
  explanationLlmProvider: ConfiguredLLMProvider;
  advisorLlmProvider: ConfiguredLLMProvider;
  advisorMemoryProvider: "none" | "redis";
  knowledgeRetrievalMode: KnowledgeRetrievalMode;
  knowledgeEmbeddingProvider: KnowledgeEmbeddingProvider;
  allowMockProvidersInProduction: boolean;
  releaseVersion: string;
  commitSha: string;
  buildTime: string;
};

export class RuntimeConfigurationError extends Error {
  constructor(public readonly code: "INVALID_RUNTIME_CONFIGURATION" | "MOCK_PROVIDER_FORBIDDEN") {
    super(code === "MOCK_PROVIDER_FORBIDDEN" ? "Mock providers are not permitted in production." : "Runtime configuration is invalid.");
    this.name = "RuntimeConfigurationError";
  }
}

const truthy = new Set(["true", "1"]);
const falsy = new Set(["false", "0"]);
function parseBoolean(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || !value.trim()) return fallback;
  const normalized = value.trim().toLowerCase();
  if (truthy.has(normalized)) return true;
  if (falsy.has(normalized)) return false;
  throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION");
}
function parseOrigins(value: string | undefined): string[] { return value?.trim() ? value.split(",").map((entry) => entry.trim()).filter(Boolean) : []; }
function parseTrustProxy(value: string | undefined): boolean | number {
  if (!value?.trim()) return false;
  const normalized = value.trim().toLowerCase();
  if (normalized === "true") return true;
  if (normalized === "false") return false;
  if (/^\d+$/.test(normalized)) {
    const hops = Number(normalized);
    if (Number.isSafeInteger(hops) && hops <= 10) return hops;
  }
  throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION");
}

export function resolveRuntimeConfiguration(values: BackendEnvironment = process.env): RuntimeConfiguration {
  const input = z.object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    HOST: z.string().trim().min(1).default("127.0.0.1"),
    PORT: z.coerce.number().int().min(1).max(65535).default(5000),
    REQUEST_BODY_LIMIT: z.string().trim().regex(/^\d+(?:kb|mb|b)$/i).default("100kb"),
    PRODUCT_SOURCE_PROVIDERS: z.string().optional(),
    REQUIREMENT_LLM_PROVIDER: providerSchema.default("mock"),
    EXPLANATION_LLM_PROVIDER: providerSchema.default("mock"),
    ADVISOR_LLM_PROVIDER: providerSchema.default("mock"),
    ADVISOR_MEMORY_PROVIDER: z.enum(["none", "redis"]).default("none"),
    KNOWLEDGE_RETRIEVAL_MODE: retrievalModeSchema.default("lexical"),
    KNOWLEDGE_EMBEDDING_PROVIDER: embeddingProviderSchema.default("none")
  }).safeParse({ ...values, REQUIREMENT_LLM_PROVIDER: values.REQUIREMENT_LLM_PROVIDER ?? (values.GEMINI_API_KEY?.trim() ? "gemini" : undefined) });
  if (!input.success) throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION");
  let trustProxy: boolean | number;
  try { trustProxy = parseTrustProxy(values.TRUST_PROXY); } catch { throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION"); }
  const origins = originSchema.array().safeParse(parseOrigins(values.CORS_ALLOWED_ORIGINS));
  if (!origins.success) throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION");
  const productValues = (input.data.PRODUCT_SOURCE_PROVIDERS || values.PRODUCT_SOURCE_PROVIDER || "mock").split(",").map((entry) => entry.trim()).filter(Boolean);
  const products = z.array(productProviderSchema).min(1).safeParse([...new Set(productValues)]);
  if (!products.success) throw new RuntimeConfigurationError("INVALID_RUNTIME_CONFIGURATION");
  const configuration: RuntimeConfiguration = {
    nodeEnv: input.data.NODE_ENV, host: input.data.HOST, port: input.data.PORT,
    corsAllowedOrigins: [...new Set(origins.data)], trustProxy, requestBodyLimit: input.data.REQUEST_BODY_LIMIT,
    productSourceProviders: products.data, requirementLlmProvider: input.data.REQUIREMENT_LLM_PROVIDER,
    explanationLlmProvider: input.data.EXPLANATION_LLM_PROVIDER, advisorLlmProvider: input.data.ADVISOR_LLM_PROVIDER,
    advisorMemoryProvider: input.data.ADVISOR_MEMORY_PROVIDER, knowledgeRetrievalMode: input.data.KNOWLEDGE_RETRIEVAL_MODE,
    knowledgeEmbeddingProvider: input.data.KNOWLEDGE_EMBEDDING_PROVIDER,
    allowMockProvidersInProduction: parseBoolean(values.ALLOW_MOCK_PROVIDERS_IN_PRODUCTION, false),
    releaseVersion: values.BUYWISE_RELEASE_VERSION?.trim() || "local",
    commitSha: values.BUYWISE_COMMIT_SHA?.trim() || "unknown",
    buildTime: values.BUYWISE_BUILD_TIME?.trim() || "unknown"
  };
  const usesMock = configuration.productSourceProviders.includes("mock") || configuration.requirementLlmProvider === "mock" || configuration.explanationLlmProvider === "mock" || configuration.advisorLlmProvider === "mock" || configuration.knowledgeEmbeddingProvider === "mock";
  if (configuration.nodeEnv === "production" && usesMock && !configuration.allowMockProvidersInProduction) throw new RuntimeConfigurationError("MOCK_PROVIDER_FORBIDDEN");
  return configuration;
}
