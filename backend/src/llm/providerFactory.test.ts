import { describe, expect, it } from "vitest";
import { createLLMProvider } from "./providerFactory";
import { GeminiLLMProvider } from "./providers/geminiProvider";
import { OllamaLLMProvider } from "./providers/ollamaProvider";

describe("createLLMProvider", () => {
  it("selects each provider without initializing external clients", () => {
    expect(createLLMProvider("mock").name).toBe("mock");
    expect(createLLMProvider("gemini").name).toBe("gemini");
    expect(createLLMProvider("ollama").name).toBe("ollama");
  });
  it("reports missing provider configuration safely", async () => {
    await expect(new GeminiLLMProvider({}).parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_CONFIGURATION_ERROR" });
    await expect(new OllamaLLMProvider({}).parseRequirements("laptop")).rejects.toMatchObject({ code: "LLM_CONFIGURATION_ERROR" });
  });
});
