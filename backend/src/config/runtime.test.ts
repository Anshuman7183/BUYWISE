import { describe, expect, it } from "vitest";
import { resolveRuntimeConfiguration, RuntimeConfigurationError } from "./runtime";

const development = { NODE_ENV: "development", PRODUCT_SOURCE_PROVIDERS: "mock", REQUIREMENT_LLM_PROVIDER: "mock", EXPLANATION_LLM_PROVIDER: "mock", ADVISOR_LLM_PROVIDER: "mock", ADVISOR_MEMORY_PROVIDER: "none", KNOWLEDGE_RETRIEVAL_MODE: "lexical", KNOWLEDGE_EMBEDDING_PROVIDER: "none" };

describe("runtime configuration", () => {
  it("uses safe development defaults", () => { expect(resolveRuntimeConfiguration(development)).toMatchObject({ port: 5000, trustProxy: false, requestBodyLimit: "100kb" }); });
  it("validates production configuration and rejects mocks unless explicitly allowed", () => {
    expect(() => resolveRuntimeConfiguration({ ...development, NODE_ENV: "production", CORS_ALLOWED_ORIGINS: "https://app.example.com" })).toThrow(RuntimeConfigurationError);
    expect(resolveRuntimeConfiguration({ ...development, NODE_ENV: "production", CORS_ALLOWED_ORIGINS: "https://app.example.com", ALLOW_MOCK_PROVIDERS_IN_PRODUCTION: "true" }).corsAllowedOrigins).toEqual(["https://app.example.com"]);
  });
  it("rejects malformed ports and origins", () => {
    expect(() => resolveRuntimeConfiguration({ ...development, PORT: "70000" })).toThrow(RuntimeConfigurationError);
    expect(() => resolveRuntimeConfiguration({ ...development, CORS_ALLOWED_ORIGINS: "not-an-origin" })).toThrow(RuntimeConfigurationError);
  });
});
