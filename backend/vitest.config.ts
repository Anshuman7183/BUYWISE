import { defineConfig } from "vitest/config";

// Tests never use keys or external services, whatever is in backend/.env.
export default defineConfig({
  test: {
    env: {
      GEMINI_API_KEY: "",
      SHOPIFY_CLIENT_ID: "", SHOPIFY_CLIENT_SECRET: "", SERP_API_KEY: "",
      SUPABASE_URL: "",
      SUPABASE_KEY: "",
      REDIS_URL: "",
      PRODUCT_SOURCE_PROVIDERS: "mock",
      LLM_PROVIDER: "mock",
      REQUIREMENT_LLM_PROVIDER: "mock",
      EXPLANATION_LLM_PROVIDER: "mock",
      ADVISOR_LLM_PROVIDER: "mock",
      ADVISOR_MEMORY_PROVIDER: "none",
      KNOWLEDGE_RETRIEVAL_MODE: "lexical",
      KNOWLEDGE_EMBEDDING_PROVIDER: "none"
    }
  }
});
