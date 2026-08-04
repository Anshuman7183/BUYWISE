import { describe, expect, it, vi } from "vitest";
import { RecommendationResponseSchema, type Product } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import { createCanonicalGraph } from "./canonicalGraph";

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: [], constraints: [] };
const product: Product = {
  id: "product-one", canonicalKey: "mock|product-one", title: "Sample Laptop", brand: null, model: null, category: "laptop", source: "mock", merchant: "Amazon", seller: null,
  price: 65000, originalPrice: null, currency: "INR", rating: 4.5, reviewCount: 100, availability: null, imageUrl: null,
  productUrl: "https://example.com/product-one", specifications: { memory: "16 GB" }, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.8
};
const record = { product, provenance: [{ source: "mock", sourceId: "one", merchant: "Amazon", merchantUrl: null, productPageUrl: product.productUrl }], ranking: { position: 1, score: 80, breakdown: { relevance: 80, budgetFit: 80, useCaseFit: 80, priorityFit: 50, ratingQuality: 80, reviewConfidence: 50, specificationFit: 70, dataCompleteness: 80, valueScore: 70, penalties: 0, total: 80 }, matchedSignals: ["16 GB RAM"], missingSignals: [] } } as RankedProductRecord;

describe("canonical explanation graph", () => {
  it("runs the pipeline before one explanation call and keeps diagnostics internal", async () => {
    const events: string[] = [];
    const pipeline = { process: vi.fn(async () => { events.push("pipeline"); return { status: "success" as const, records: [record], sources: [{ name: "mock", status: "success" as const, productCount: 1, message: null }], warnings: [], metrics: { candidateCount: 1, normalizedCount: 1, rejectedCount: 0, duplicateCount: 0, rankedCount: 1, finalCount: 1, durationMs: 1 } }; }) };
    const explanationService = { generate: vi.fn(async (context) => { events.push("explanation"); expect(context.products[0]?.productId).toBe(product.id); expect(context.requirements).toEqual(requirements); return { explanation: { overview: "Grounded overview", products: [{ productId: product.id, summary: "Grounded summary", strengths: ["16 GB RAM"], tradeoffs: [] }] }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 }; }) };
    const graph = createCanonicalGraph(pipeline, explanationService);
    const result = await graph.invoke({ query: "laptop for coding", requirements });
    expect(events).toEqual(["pipeline", "explanation"]);
    expect(explanationService.generate).toHaveBeenCalledTimes(1);
    expect(result.products).toEqual([product]);
    expect(result.recommendationExplanation?.products[0]?.productId).toBe(product.id);
    expect(result.explanationProvider).toBe("mock");
    expect(result.rankedProductRecords?.[0]?.ranking).toBeDefined();
    const publicResponse = RecommendationResponseSchema.safeParse({ requestId: "request", query: "laptop for coding", requirements, products: result.products, summary: null, explanation: result.recommendationExplanation, warnings: result.warnings ?? [], sources: result.sources ?? [], generatedAt: "2026-08-03T00:00:00Z" });
    expect(publicResponse.success).toBe(true);
    expect(JSON.stringify(publicResponse.success ? publicResponse.data : {})).not.toContain("ranking");
  });

  it("skips explanation generation for empty products", async () => {
    const explanationService = { generate: vi.fn() };
    const pipeline = { process: vi.fn(async () => ({ status: "success" as const, records: [], sources: [], warnings: [], metrics: { candidateCount: 0, normalizedCount: 0, rejectedCount: 0, duplicateCount: 0, rankedCount: 0, finalCount: 0, durationMs: 1 } })) };
    const graph = createCanonicalGraph(pipeline, explanationService);
    const result = await graph.invoke({ query: "laptop", requirements });
    expect(explanationService.generate).not.toHaveBeenCalled();
    expect(result.recommendationExplanation).toBeNull();
  });
});
