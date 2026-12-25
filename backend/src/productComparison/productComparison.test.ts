import { describe, expect, it } from "vitest";
import { ComparisonRequestSchema, ComparisonResponseSchema, type ParsedRequirements, type Product } from "@buywise/contracts";
import { compareProducts } from ".";
import { sampleCatalogue } from "../demo/sampleCatalogue";

const requirements: ParsedRequirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: ["coding"], priorities: ["performance"], constraints: [] };
const product = (id: string, price: number | null, rating: number | null, reviewCount: number | null): Product => ({ id, canonicalKey: id, title: `Laptop ${id}`, brand: null, model: null, category: "laptop", source: "mock", merchant: id === "one" ? "Amazon" : "Flipkart", seller: null, price, originalPrice: null, currency: "INR", rating, reviewCount, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: id === "one" ? { memory: "16 GB", storage: "512 GB SSD" } : { memory: "8 GB" }, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.8 });

describe("deterministic product comparison", () => {
  it("validates request bounds and duplicate identity", () => {
    expect(ComparisonRequestSchema.safeParse({ products: [product("one", 1, 4, 1)], requirements }).success).toBe(false);
    expect(ComparisonRequestSchema.safeParse({ products: [product("one", 1, 4, 1), product("one", 2, 3, 2)], requirements }).success).toBe(false);
    expect(ComparisonRequestSchema.safeParse({ products: [product("one", 1, 4, 1), product("two", 2, 3, 2)], requirements }).success).toBe(true);
  });
  it("preserves order, marks factual best values, and recommends deterministically", () => {
    const response = compareProducts([product("one", 60000, 4.5, 100), product("two", 65000, 4.1, 50)], requirements, { now: () => new Date("2026-08-03T00:00:00Z"), comparisonId: () => "comparison-test" });
    expect(response.products.map((item) => item.id)).toEqual(["one", "two"]);
    expect(response.criteria.find((criterion) => criterion.key === "price")?.bestProductIds).toEqual(["one"]);
    expect(response.criteria.find((criterion) => criterion.key === "merchant")?.bestProductIds).toEqual([]);
    expect(response.criteria.find((criterion) => criterion.key === "specification:memory")?.values.map((value) => value.productId)).toEqual(["one", "two"]);
    expect(response.recommendation.productId).toBe("one");
    expect(response.recommendation.reasons.length).toBeLessThanOrEqual(3);
    expect(JSON.stringify(response)).not.toContain("score");
    expect(ComparisonResponseSchema.safeParse(response).success).toBe(true);
  });
  it("keeps missing values unknown and does not mutate input", () => {
    const input = [product("one", null, null, null), product("two", null, null, null)]; const before = JSON.stringify(input);
    const response = compareProducts(input, requirements, { comparisonId: () => "missing" });
    expect(response.criteria.find((criterion) => criterion.key === "price")?.values.every((value) => value.status === "unknown")).toBe(true);
    expect(response.warnings).toContain("Every selected product is missing a current price.");
    expect(JSON.stringify(input)).toBe(before);
  });
  it("supports ties and bounded specification rows", () => {
    const first = product("one", 60000, 4.5, 100); const second = product("two", 60000, 4.5, 100);
    const response = compareProducts([first, second], requirements, { comparisonId: () => "ties" });
    expect(response.criteria.find((criterion) => criterion.key === "price")?.bestProductIds).toEqual(["one", "two"]);
    expect(response.criteria.filter((criterion) => criterion.key.startsWith("specification:")).length).toBeLessThanOrEqual(10);
  });
  it("agrees with the results page on samples, and doesn't call the cheaper of two the cheapest", () => {
    const laptops = sampleCatalogue.categories.find((category) => category.id === "laptop")!.products;
    const pick = (name: string): Product => { const sample = laptops.find((item) => item.title.startsWith(name))!; return { ...product(name, sample.price, null, null), title: sample.title, specifications: sample.specifications }; };
    const ask = { ...requirements, priorities: [] };
    const response = compareProducts([pick("Dovan Work"), pick("Quillon Create")], ask, { query: "laptop under 70000 for coding" });
    expect(response.recommendation.productId).toBe("Quillon Create");
    expect(response.recommendation.tradeoffs).toContain("Costs ₹34,000 more than the cheapest option");
    expect(compareProducts([pick("Dovan Work"), pick("Ostra Game")], ask, { query: "laptop under 70000 for coding" }).recommendation.productId).toBe("Dovan Work");
  });
});
