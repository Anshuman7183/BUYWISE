import { describe, expect, it } from "vitest";
import { LLMProviderError } from "./errors";
import { classifyGeminiDiagnosticFailure } from "./geminiDiagnosticClassifier";

describe("Gemini diagnostic failure classification", () => {
  it.each([
    [{ status: 401 }, "GEMINI_UNAUTHORIZED"], [{ status: 403 }, "GEMINI_FORBIDDEN"], [{ status: 404 }, "GEMINI_MODEL_NOT_FOUND"],
    [{ status: 429, message: "rate limit" }, "GEMINI_RATE_LIMITED"], [{ status: 429, message: "quota exhausted" }, "GEMINI_QUOTA_EXHAUSTED"],
    [{ status: 503 }, "GEMINI_PROVIDER_UNAVAILABLE"], [{ code: "ETIMEDOUT" }, "GEMINI_TIMEOUT"], [{ code: "ECONNRESET" }, "GEMINI_NETWORK_ERROR"]
  ])("classifies safe provider metadata", (error, expected) => { expect(classifyGeminiDiagnosticFailure(error)).toBe(expected); });
  it("maps typed configuration, invalid response, and cancellation errors", () => {
    expect(classifyGeminiDiagnosticFailure(new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini API key is not configured."))).toBe("GEMINI_KEY_NOT_CONFIGURED");
    expect(classifyGeminiDiagnosticFailure(new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini model is not configured."))).toBe("GEMINI_MODEL_NOT_CONFIGURED");
    expect(classifyGeminiDiagnosticFailure(new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "invalid"))).toBe("GEMINI_INVALID_RESPONSE");
    expect(classifyGeminiDiagnosticFailure({ code: "ABORT_ERR" })).toBe("GEMINI_CANCELLED");
  });
});
