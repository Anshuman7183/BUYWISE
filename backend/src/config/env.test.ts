import { describe, expect, it } from "vitest";
import { loadBackendEnvironment, mergeBackendEnvironment, resolveAdvisorMemoryConfiguration, resolveLLMProvider } from "./env";

describe("independent LLM provider configuration", () => {
  it("prefers capability-specific settings over legacy LLM_PROVIDER", () => {
    expect(resolveLLMProvider("gemini", "mock")).toBe("gemini");
    expect(resolveLLMProvider("mock", "gemini")).toBe("mock");
  });
  it("uses legacy setting as fallback and mock for missing or invalid values", () => {
    expect(resolveLLMProvider(undefined, "ollama")).toBe("ollama");
    expect(resolveLLMProvider(undefined, undefined)).toBe("mock");
    expect(resolveLLMProvider(" unsupported ", "gemini")).toBe("mock");
    expect(resolveLLMProvider(" GEMINI ", "mock")).toBe("gemini");
  });
  it("keeps requirement and explanation selections independent", () => {
    expect(resolveLLMProvider("mock", "gemini")).not.toBe(resolveLLMProvider("ollama", "gemini"));
  });
  it("gives backend values precedence over root fallback while process values win", () => {
    expect(mergeBackendEnvironment({ ADVISOR_MEMORY_PROVIDER: "none", REDIS_URL: "root" }, { ADVISOR_MEMORY_PROVIDER: "redis", REDIS_URL: "backend" }, {})).toMatchObject({ ADVISOR_MEMORY_PROVIDER: "redis", REDIS_URL: "backend" });
    expect(mergeBackendEnvironment({}, { ADVISOR_MEMORY_PROVIDER: "redis" }, { ADVISOR_MEMORY_PROVIDER: "none" }).ADVISOR_MEMORY_PROVIDER).toBe("none");
  });
  it("resolves safe memory diagnostics without exposing a URL", () => {
    expect(resolveAdvisorMemoryConfiguration({ ADVISOR_MEMORY_PROVIDER: "redis", REDIS_URL: "configured", ADVISOR_SESSION_TTL_SECONDS: "300", REDIS_CONNECT_TIMEOUT_MS: "3000" })).toEqual({ memoryProvider: "redis", redisUrlConfigured: true, sessionTtlSeconds: 300, connectTimeoutMs: 3000 });
    expect(resolveAdvisorMemoryConfiguration({})).toMatchObject({ memoryProvider: "none", redisUrlConfigured: false });
  });
  it("does not replace explicitly supplied process variables when loading", () => {
    const target: Record<string, string | undefined> = { ADVISOR_MEMORY_PROVIDER: "none" };
    loadBackendEnvironment(target);
    expect(target.ADVISOR_MEMORY_PROVIDER).toBe("none");
  });
});
