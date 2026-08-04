import { describe, expect, it } from "vitest";
import { ProductSchema } from "@buywise/contracts";
import { normalizeCandidate } from "./normalizeCandidate";
import { normalizeProductBatch } from "./normalizeProductBatch";
import { calculateCompleteness } from "./completeness";
import type { ProductCandidate } from "../productSources";

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };
const candidate: ProductCandidate = { sourceId: "a1", title: "  Sample   Laptop  ", merchant: "Amazon", price: 60000, originalPrice: 70000, currency: "INR", rating: 4.5, reviewCount: 20, merchantUrl: "https://example.com/merchant", productPageUrl: "https://example.com/product", imageUrl: "https://example.com/image.jpg", delivery: "Tomorrow", snippet: "not a specification" };

describe("product normalization", () => {
  it("normalizes valid candidates and validates canonical products", () => {
    const result = normalizeProductBatch({ candidates: [candidate], requirements }, { source: "amazon", clock: () => "2026-01-01T00:00:00.000Z" });
    expect(result.outputCount).toBe(1); expect(ProductSchema.safeParse(result.records[0]?.product).success).toBe(true);
    expect(result.records[0]?.product).toMatchObject({ title: "Sample Laptop", category: "laptop", brand: null, model: null, seller: null, availability: null, specifications: {}, fetchedAt: "2026-01-01T00:00:00.000Z" });
  });
  it("creates stable identities and prefers product page URLs", () => {
    const first = normalizeCandidate(candidate, "amazon", requirements, "2026-01-01T00:00:00.000Z").record;
    const second = normalizeCandidate(candidate, "amazon", requirements, "2026-01-01T00:00:00.000Z").record;
    expect(first?.product.id).toBe(second?.product.id); expect(first?.product.canonicalKey).toBe(second?.product.canonicalKey); expect(first?.product.productUrl).toBe(candidate.productPageUrl);
    const fallback = normalizeCandidate({ ...candidate, productPageUrl: null }, "amazon", requirements, "2026-01-01T00:00:00.000Z").record;
    expect(fallback?.product.productUrl).toBe(candidate.merchantUrl);
  });
  it("rejects candidates without a valid required URL", () => {
    const result = normalizeProductBatch({ candidates: [{ ...candidate, productPageUrl: "bad", merchantUrl: null }], requirements }, { source: "amazon", clock: () => "2026-01-01T00:00:00.000Z" });
    expect(result).toMatchObject({ inputCount: 1, outputCount: 0, rejectedCount: 1 }); expect(result.warnings[0]).not.toContain("{");
  });
  it("keeps missing and invalid optional numeric values null", () => {
    const result = normalizeCandidate({ ...candidate, price: null, rating: 9, reviewCount: 1.2 }, "google_shopping", requirements, "2026-01-01T00:00:00.000Z").record;
    expect(result?.product).toMatchObject({ price: null, rating: null, reviewCount: null, currency: "INR" });
  });
  it("uses source-derived Amazon merchant only when merchant is missing", () => {
    expect(normalizeCandidate({ ...candidate, merchant: null }, "amazon", requirements, "2026-01-01T00:00:00.000Z").record?.product.merchant).toBe("Amazon");
    expect(normalizeCandidate({ ...candidate, merchant: null }, "mock", requirements, "2026-01-01T00:00:00.000Z").record).toBeNull();
  });
  it("preserves order, does not deduplicate, and uses one batch timestamp", () => {
    const result = normalizeProductBatch({ candidates: [candidate, candidate, { ...candidate, title: "" }], requirements }, { source: "mock", clock: () => "2026-01-01T00:00:00.000Z" });
    expect(result).toMatchObject({ inputCount: 3, outputCount: 2, rejectedCount: 1 }); expect(result.records[0]?.product.id).toBe(result.records[1]?.product.id); expect(new Set(result.records.map((record) => record.product.fetchedAt))).toEqual(new Set(["2026-01-01T00:00:00.000Z"]));
  });
  it("keeps completeness deterministic and bounded", () => {
    const product = normalizeCandidate(candidate, "amazon", requirements, "2026-01-01T00:00:00.000Z").record?.product;
    expect(product?.dataCompleteness).toBeGreaterThanOrEqual(0); expect(product?.dataCompleteness).toBeLessThanOrEqual(1); expect(product?.dataCompleteness).toBe(calculateCompleteness(product!));
  });
  it("does not mutate input candidates", () => {
    const before = JSON.stringify(candidate); normalizeProductBatch({ candidates: [candidate], requirements }, { source: "amazon", clock: () => "2026-01-01T00:00:00.000Z" }); expect(JSON.stringify(candidate)).toBe(before);
  });
});
