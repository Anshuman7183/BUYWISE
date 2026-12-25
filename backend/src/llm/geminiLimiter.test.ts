import { describe, expect, it, vi } from "vitest";
import { createMinuteLimiter } from "./geminiLimiter";
import { GeminiLLMProvider } from "./providers/geminiProvider";

describe("Gemini calls per minute", () => {
  it("allows 14 in a minute, then waits", () => {
    let time = 0;
    const take = createMinuteLimiter(14, () => time);
    expect(Array.from({ length: 15 }, () => take()).filter(Boolean)).toHaveLength(14);
    time = 60_001;
    expect(take()).toBe(true);
  });
  it("does not call Gemini past the limit", async () => {
    const generateContent = vi.fn();
    const provider = new GeminiLLMProvider({ apiKey: "test", model: "test-model" }, () => ({ generateContent }), () => false);
    await expect(provider.parseRequirements("kettle")).rejects.toMatchObject({ code: "LLM_UNAVAILABLE" });
    expect(generateContent).not.toHaveBeenCalled();
  });
});
