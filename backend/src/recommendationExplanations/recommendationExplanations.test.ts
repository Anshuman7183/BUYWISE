import { describe, expect, it, vi } from "vitest";
import { buildExplanationContext, createExplanationProvider, GeminiExplanationProvider, MockExplanationProvider, OllamaExplanationProvider, RecommendationExplanationService, RecommendationExplanationSchema, validateGroundedExplanation } from ".";
import type { RankedProductRecord } from "../productRanking";

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: ["performance"], constraints: [] };
function record(id: string, position: number): RankedProductRecord {
  return { product: { id, canonicalKey: id, title: `Laptop ${id}`, brand: null, model: null, category: "laptop", source: "mock", merchant: "Amazon", seller: null, price: position === 2 ? null : 60000, originalPrice: null, currency: "INR", rating: 4.5, reviewCount: 100, availability: null, imageUrl: "https://example.com/image", productUrl: `https://example.com/${id}`, specifications: { RAM: "16 GB" }, fetchedAt: "2025-01-01T00:00:00.000Z", dataCompleteness: 0.8 }, provenance: [{ source: "mock", sourceId: id, merchant: "Amazon", merchantUrl: "https://example.com", productPageUrl: `https://example.com/${id}` }], ranking: { position, score: 80, breakdown: { relevance: 80, budgetFit: 80, useCaseFit: 80, priorityFit: 80, ratingQuality: 80, reviewConfidence: 80, specificationFit: 80, dataCompleteness: 80, valueScore: 80, penalties: 0, total: 80 }, matchedSignals: ["Within budget", "16 GB RAM"], missingSignals: ["Battery information unavailable"] } };
}
const context = buildExplanationContext("Best laptop", requirements, [record("one", 1), record("two", 2)]);

describe("recommendation explanations", () => {
  it("bounds context, preserves order, and excludes sensitive fields", () => {
    const result = buildExplanationContext("query", requirements, Array.from({ length: 7 }, (_, i) => { const live = record(String(i), i + 1); return { ...live, product: { ...live.product, source: "shopify_catalog" } }; }));
    expect(result.products).toHaveLength(5);
    expect(result.products.map((p) => p.productId)).toEqual(["0", "1", "2", "3", "4"]);
    expect(JSON.stringify(result)).not.toContain("productUrl");
    expect(JSON.stringify(result)).not.toContain("provenance");
    expect(JSON.stringify(result)).not.toContain("breakdown");
  });
  it("explains every sample product, because samples cost nothing to explain", () => {
    const samples = Array.from({ length: 7 }, (_, i) => { const item = record(String(i), i + 1); return { ...item, product: { ...item.product, source: "mock" } }; });
    expect(buildExplanationContext("query", requirements, samples).products).toHaveLength(7);
  });
  it("does not mutate ranked records", () => { const input = [record("one", 1)]; const before = JSON.stringify(input); buildExplanationContext("q", requirements, input); expect(JSON.stringify(input)).toBe(before); });
  it("produces deterministic grounded mock output", async () => { const provider = new MockExplanationProvider(); const first = await provider.generateExplanation(context); const second = await provider.generateExplanation(context); expect(first).toEqual(second); expect(first.products[0]?.strengths).toContain("Within budget"); expect(first.products[1]?.tradeoffs).toContain("Current price is unavailable"); });
  it("rejects unknown and duplicate IDs and reorders valid output", () => {
    expect(() => validateGroundedExplanation({ overview: "x", products: [{ productId: "unknown", summary: "x", strengths: [], tradeoffs: [] }] }, context)).toThrow();
    expect(() => validateGroundedExplanation({ overview: "x", products: [{ productId: "one", summary: "x", strengths: [], tradeoffs: [] }, { productId: "one", summary: "x", strengths: [], tradeoffs: [] }] }, context)).toThrow();
    const result = validateGroundedExplanation({ overview: "x", products: [{ productId: "two", summary: "two", strengths: ["a", "a"], tradeoffs: ["a", "b"] }, { productId: "one", summary: "one", strengths: ["c"], tradeoffs: [] }] }, context);
    expect(result.products.map((p) => p.productId)).toEqual(["one", "two"]); expect(result.products[1]?.strengths).toEqual(["a"]); expect(result.products[1]?.tradeoffs).toEqual(["b"]);
  });
  it("enforces schema bounds", () => { expect(() => RecommendationExplanationSchema.parse({ overview: "", products: [] })).toThrow(); expect(() => RecommendationExplanationSchema.parse({ overview: "ok", products: [{ productId: "x", summary: "ok", strengths: ["a", "b", "c", "d"], tradeoffs: [] }] })).toThrow(); });
  it("selects providers without initializing unavailable clients", () => { expect(createExplanationProvider("mock")).toBeInstanceOf(MockExplanationProvider); expect(createExplanationProvider("gemini")).toHaveProperty("name", "gemini"); expect(createExplanationProvider("ollama")).toHaveProperty("name", "ollama"); });
  it("falls back safely when the primary provider fails", async () => { const primary = { name: "gemini", generateExplanation: vi.fn().mockRejectedValue(new Error("raw provider output")) }; const result = await new RecommendationExplanationService(primary).generate(context); expect(result.fallbackUsed).toBe(true); expect(result.explanation).not.toBeNull(); expect(result.warning).not.toContain("raw provider output"); });
  it("returns null when both providers fail", async () => { const primary = { name: "gemini", generateExplanation: vi.fn().mockRejectedValue(new Error("x")) }; const fallback = { name: "mock", generateExplanation: vi.fn().mockRejectedValue(new Error("y")) }; const result = await new RecommendationExplanationService(primary, fallback).generate(context); expect(result.explanation).toBeNull(); expect(result.warning).toBeTruthy(); });
  it("preserves cancellation instead of falling back", async () => { const controller = new AbortController(); controller.abort(); const primary = { name: "gemini", generateExplanation: vi.fn().mockRejectedValue(new Error("cancel")) }; await expect(new RecommendationExplanationService(primary).generate(context, { signal: controller.signal })).rejects.toThrow("cancel"); });
  it("validates mocked structured Gemini and Ollama transports", async () => {
    const geminiFactory = () => ({ generateContent: vi.fn().mockResolvedValue({ text: JSON.stringify({ overview: "ok", products: [{ productId: "one", summary: "grounded", strengths: [], tradeoffs: [] }, { productId: "two", summary: "grounded", strengths: [], tradeoffs: [] }] }) }) });
    const gemini = new GeminiExplanationProvider({ apiKey: "test", model: "test" }, geminiFactory);
    const result = await gemini.generateExplanation(context); expect(result.products).toHaveLength(2);
    const ollama = new OllamaExplanationProvider({ model: "test" }, { generate: vi.fn().mockResolvedValue({ response: JSON.stringify({ overview: "ok", products: [{ productId: "one", summary: "grounded", strengths: [], tradeoffs: [] }, { productId: "two", summary: "grounded", strengths: [], tradeoffs: [] }] }) }) });
    expect((await ollama.generateExplanation(context)).products).toHaveLength(2);
  });
});
