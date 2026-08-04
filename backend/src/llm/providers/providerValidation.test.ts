import { describe, expect, it } from "vitest";
import { ParsedRequirementsSchema } from "@buywise/contracts";
import { GeminiLLMProvider } from "./geminiProvider";
import { OllamaLLMProvider } from "./ollamaProvider";

describe("provider response validation", () => {
  it("normalizes duplicate and blank array values through the shared schema", () => {
    const result = ParsedRequirementsSchema.parse({ category: null, budget: { min: null, max: null, currency: "INR" }, intendedUses: [" coding ", "", "coding"], priorities: ["battery", "battery"], constraints: [""] });
    expect(result.intendedUses).toEqual(["coding"]);
    expect(result.priorities).toEqual(["battery"]);
    expect(result.constraints).toEqual([]);
  });
  it("fails safely when Gemini credentials are incomplete", async () => {
    await expect(new GeminiLLMProvider({ model: "test" }).parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_CONFIGURATION_ERROR" });
    await expect(new GeminiLLMProvider({ apiKey: "test" }).parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_CONFIGURATION_ERROR" });
  });
  it("fails safely when Ollama model is missing", async () => {
    await expect(new OllamaLLMProvider().parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_CONFIGURATION_ERROR" });
  });
  it("rejects malformed Gemini output", async () => {
    const provider = new GeminiLLMProvider({ apiKey: "test", model: "test" }, () => ({ generateContent: async () => ({ text: "{}" }) }));
    await expect(provider.parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_INVALID_RESPONSE" });
  });
  it("rejects malformed Ollama output", async () => {
    const provider = new OllamaLLMProvider({ model: "test" }, { generate: async () => ({ response: "not-json" }) });
    await expect(provider.parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_INVALID_RESPONSE" });
  });
});
