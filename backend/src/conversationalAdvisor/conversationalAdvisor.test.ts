import { describe, expect, it, vi } from "vitest";
import { resolveLLMProvider } from "../config/env";
import type { RankedProductRecord } from "../productRanking";
import { buildAdvisorContext } from "./buildAdvisorContext";
import { createAdvisorProvider } from "./advisorProviderFactory";
import { validateGroundedAdvisorReply } from "./schemas";
import { ConversationalAdvisorService } from "./conversationalAdvisorService";
import { MockAdvisorProvider } from "./providers/mockAdvisorProvider";
import { GeminiAdvisorProvider } from "./providers/geminiAdvisorProvider";
import { OllamaAdvisorProvider } from "./providers/ollamaAdvisorProvider";
import type { ConversationalAdvisorContext } from "./types";

const product = (id: string, price: number | null, rating: number | null): RankedProductRecord => ({
  product: { id, canonicalKey: id, title: `Laptop ${id}`, brand: null, model: null, category: "laptop", source: "mock", merchant: "Sample", seller: null, price, originalPrice: null, currency: "INR", rating, reviewCount: 10, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: { RAM: "16 GB" }, fetchedAt: "2026-08-02T00:00:00Z", dataCompleteness: 0.8 },
  provenance: [],
  ranking: { position: Number(id.replace(/\D/g, "")) || 1, score: 80, breakdown: { relevance: 80, budgetFit: 80, useCaseFit: 80, priorityFit: 80, ratingQuality: 80, reviewConfidence: 80, specificationFit: 80, dataCompleteness: 80, valueScore: 80, penalties: 0, total: 80 }, matchedSignals: ["Within budget"], missingSignals: ["Battery information unavailable"] }
});

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: [], constraints: [] };
const context = (): ConversationalAdvisorContext => buildAdvisorContext({ originalQuery: "laptop under ₹70000", requirements, rankedRecords: [product("p1", 50000, 4.2), product("p2", null, null)], selectedProductIds: ["p1", "p2"], history: Array.from({ length: 8 }, (_, index) => ({ role: index % 2 ? "assistant" as const : "user" as const, content: `message ${index}` })) });

describe("conversational advisor", () => {
  it("resolves advisor configuration independently with safe fallback", () => {
    expect(resolveLLMProvider("gemini", "ollama")).toBe("gemini");
    expect(resolveLLMProvider("invalid", "ollama")).toBe("mock");
    expect(resolveLLMProvider(undefined, undefined)).toBe("mock");
    expect(createAdvisorProvider("mock").name).toBe("mock");
  });

  it("builds bounded context without URLs, provenance, metrics, or breakdowns", () => {
    const result = buildAdvisorContext({ originalQuery: " query ", requirements, rankedRecords: Array.from({ length: 20 }, (_, index) => product(`p${index}`, index, 4)), selectedProductIds: ["p0", "unknown"], history: Array.from({ length: 8 }, (_, index) => ({ role: "user" as const, content: ` message ${index} ` })) });
    expect(result.products).toHaveLength(14);
    expect(result.history).toHaveLength(6);
    expect(result.selectedProductIds).toEqual(["p0"]);
    expect(JSON.stringify(result)).not.toContain("example.com");
    expect(JSON.stringify(result)).not.toContain("breakdown");
  });

  it("answers factual price, rating, changed-budget, and compare questions deterministically", async () => {
    const provider = new MockAdvisorProvider();
    expect((await provider.generateReply(context(), "Which is cheaper?")).referencedProductIds).toEqual(["p1"]);
    expect((await provider.generateReply(context(), "Which has the better rating?")).referencedProductIds).toEqual(["p1"]);
    expect((await provider.generateReply(context(), "Show me options under ₹50000 instead.")).nextAction).toBe("new_search");
    expect((await provider.generateReply(context(), "Compare the selected products.")).nextAction).toBe("compare_selected");
    const unknownPrices = { ...context(), products: context().products.map((item) => ({ ...item, price: null })) };
    expect((await provider.generateReply(unknownPrices, "Which is cheaper?")).answer).toMatch(/unavailable/i);
  });

  it("grounds IDs, removes duplicates, and preserves context order", () => {
    const result = validateGroundedAdvisorReply({ answer: "Facts", referencedProductIds: ["p2", "p1", "p1"], nextAction: "compare_selected", suggestedQuery: null }, context());
    expect(result.referencedProductIds).toEqual(["p1", "p2"]);
    expect(() => validateGroundedAdvisorReply({ answer: "Facts", referencedProductIds: ["unknown"], nextAction: "none", suggestedQuery: null }, context())).toThrow();
    expect(validateGroundedAdvisorReply({ answer: "Facts", referencedProductIds: ["p1"], nextAction: "compare_selected", suggestedQuery: null }, { ...context(), selectedProductIds: ["p1"] }).nextAction).toBe("none");
    expect(validateGroundedAdvisorReply({ answer: "Facts", referencedProductIds: [], nextAction: "none", suggestedQuery: "ignored" }, context()).suggestedQuery).toBeNull();
  });

  it("falls back safely and preserves cancellation", async () => {
    const primary = { name: "gemini", generateReply: vi.fn().mockRejectedValue(new Error("provider failure")) };
    const fallback = { name: "mock", generateReply: vi.fn().mockResolvedValue({ answer: "Grounded", referencedProductIds: [], nextAction: "none", suggestedQuery: null }) };
    const result = await new ConversationalAdvisorService(primary, fallback).answer(context(), "What is missing?");
    expect(result.fallbackUsed).toBe(true);
    expect(result.reply?.answer).toBe("Grounded");
    const signal = new AbortController(); signal.abort();
    await expect(new ConversationalAdvisorService(primary, fallback).answer(context(), "Question", { signal: signal.signal })).rejects.toBeTruthy();
    expect(fallback.generateReply).toHaveBeenCalledTimes(1);
  });

  it("validates malformed Gemini and Ollama outputs without real transports", async () => {
    const gemini = new GeminiAdvisorProvider({ apiKey: "test", model: "test" }, () => ({ generateContent: vi.fn().mockResolvedValue({ text: "{}" }) }));
    await expect(gemini.generateReply(context(), "Question")).rejects.toBeTruthy();
    const ollama = new OllamaAdvisorProvider({ model: "test" }, { generate: vi.fn().mockResolvedValue({ response: "{}" }) });
    await expect(ollama.generateReply(context(), "Question")).rejects.toBeTruthy();
  });
});
