import { describe, expect, it, vi } from "vitest";
import { createRecommendationExplanationNode } from "../langgraph/nodes/recommendationExplanationNode";

const requirements = { category: null, budget: { min: null, max: null, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };
const record = (source: string) => ({ product: { id: "p1", canonicalKey: "p1", title: "Kettle", brand: null, model: null, category: null, source, merchant: "Shop", seller: null, price: 100, originalPrice: null, currency: "INR" as const, rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: "https://example.com/p1", specifications: {}, fetchedAt: "2026-01-01T00:00:00.000Z", dataCompleteness: 0.5 }, provenance: [], ranking: { position: 1, score: 50, breakdown: {} as never, matchedSignals: [], missingSignals: [] } });
const generate = async () => ({ explanation: null, provider: "test", fallbackUsed: false, durationMs: 0, warning: null });

describe("catalog data and LLMs", () => {
  it.each([["shopify_catalog", 0], ["amazon", 1]])("%s results reach the configured LLM %i times", async (source, calls) => {
    const llm = { generate: vi.fn(generate) };
    await createRecommendationExplanationNode(llm, { generate })({ query: "kettle", requirements, rankedProductRecords: [record(source)] } as never);
    expect(llm.generate).toHaveBeenCalledTimes(calls);
  });
});
