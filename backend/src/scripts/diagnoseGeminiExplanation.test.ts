import { describe, expect, it, vi } from "vitest";
import { LLMProviderError } from "../llm/errors";
import { runGeminiExplanationDiagnostic } from "./diagnoseGeminiExplanation";

const explanation = { overview: "Grounded overview", products: [{ productId: "fictional-laptop-alpha", summary: "Grounded summary", strengths: ["Within budget"], tradeoffs: [] }, { productId: "fictional-laptop-beta", summary: "Grounded summary", strengths: [], tradeoffs: ["Weight information unavailable"] }] };

describe("Gemini explanation diagnostic", () => {
  it("stops before provider invocation when credentials are missing", async () => {
    const provider = { name: "gemini", generateExplanation: vi.fn() };
    const result = await runGeminiExplanationDiagnostic({ provider, keyConfigured: false, model: "test-model" });
    expect(result.failureCode).toBe("GEMINI_KEY_NOT_CONFIGURED");
    expect(result.generationRequestCount).toBe(0);
    expect(provider.generateExplanation).not.toHaveBeenCalled();
  });
  it("stops before provider invocation when the model is missing", async () => {
    const provider = { name: "gemini", generateExplanation: vi.fn() };
    const result = await runGeminiExplanationDiagnostic({ provider, keyConfigured: true, model: null });
    expect(result.failureCode).toBe("GEMINI_MODEL_NOT_CONFIGURED");
    expect(result.generationRequestCount).toBe(0);
    expect(provider.generateExplanation).not.toHaveBeenCalled();
  });
  it("performs exactly one injected Gemini generation with grounding validation", async () => {
    const provider = { name: "gemini", generateExplanation: vi.fn().mockResolvedValue(explanation) };
    const result = await runGeminiExplanationDiagnostic({ provider, keyConfigured: true, model: "test-model" });
    expect(provider.generateExplanation).toHaveBeenCalledTimes(1);
    expect(result).toMatchObject({ status: "success", structuredOutputValid: true, groundingValidationPassed: true, explainedProductCount: 2, generationRequestCount: 1, failureCode: null });
  });
  it("does not fallback and redacts invalid provider failures", async () => {
    const provider = { name: "gemini", generateExplanation: vi.fn().mockRejectedValue(new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "raw prompt and secret response")) };
    const result = await runGeminiExplanationDiagnostic({ provider, keyConfigured: true, model: "test-model" });
    expect(result.failureCode).toBe("GEMINI_INVALID_RESPONSE");
    expect(result.generationRequestCount).toBe(1);
    expect(JSON.stringify(result)).not.toContain("raw prompt");
    expect(JSON.stringify(result)).not.toContain("secret response");
  });
});
