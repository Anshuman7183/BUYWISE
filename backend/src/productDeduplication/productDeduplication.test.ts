import { describe, expect, it } from "vitest";
import { ProductSchema } from "@buywise/contracts";
import { deduplicateProducts } from "./deduplicateProducts";
import { normalizeListingUrl } from "./normalizeListingUrl";
import type { NormalizedProductRecord } from "../productNormalization";

const record = (source: string, id: string | null, url: string, title = "Sample Laptop", merchant = "Amazon", price: number | null = 60000): NormalizedProductRecord => ({ product: { id: `${source}-${id ?? "none"}`, canonicalKey: `${source}|${id ?? "none"}`, title, brand: null, model: null, category: "laptop", source, merchant, seller: null, price, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: url, specifications: {}, fetchedAt: "2026-01-01T00:00:00.000Z", dataCompleteness: 0.4 }, provenance: [{ source, sourceId: id, merchant, merchantUrl: url, productPageUrl: url }] });

describe("product deduplication", () => {
  it("handles empty and unique input", () => { expect(deduplicateProducts([])).toMatchObject({ inputCount: 0, outputCount: 0, duplicateCount: 0 }); expect(deduplicateProducts([record("amazon", "A", "https://amazon.in/a"), record("flipkart", "F", "https://flipkart.com/f")]).outputCount).toBe(2); });
  it("merges same Amazon ASIN and normalized URL variants", () => {
    const result = deduplicateProducts([record("amazon", "A", "https://amazon.in/a/"), record("amazon", "A", "https://amazon.in/a?utm_source=x#frag")]);
    expect(result).toMatchObject({ outputCount: 1, duplicateCount: 1 }); expect(result.records[0]?.provenance).toHaveLength(2);
    expect(normalizeListingUrl("https://amazon.in/a/?ref_=x&utm_campaign=y#x")).toBe("https://amazon.in/a");
  });
  it("merges Google Amazon representation by URL but keeps marketplaces and variants separate", () => {
    const google = record("google_shopping", "g1", "https://amazon.in/a", "Sample Laptop", "Amazon");
    const amazon = record("amazon", "A", "https://amazon.in/a", "Sample Laptop", "Amazon", null);
    expect(deduplicateProducts([google, amazon]).outputCount).toBe(1);
    expect(deduplicateProducts([record("amazon", "A", "https://amazon.in/a"), record("flipkart", "A", "https://flipkart.com/a", "Sample Laptop", "Flipkart")]).outputCount).toBe(2);
    expect(deduplicateProducts([record("amazon", "A", "https://amazon.in/a"), record("amazon", "B", "https://amazon.in/b")]).outputCount).toBe(2);
  });
  it("does not merge similar titles without listing evidence", () => { expect(deduplicateProducts([record("amazon", "A", "https://amazon.in/a", "Sample Laptop"), record("amazon", "B", "https://amazon.in/b", "Sample Laptop Pro")]).outputCount).toBe(2); });
  it("uses exact merchant/title fallback only with compatible URLs", () => {
    const a = record("mock", null, "https://example.com/a", "Exact Title", "Store"); const b = record("mock", null, "https://example.com/b", "Exact Title", "Store");
    expect(deduplicateProducts([a, b])).toMatchObject({ outputCount: 1, duplicateCount: 1 });
  });
  it("merges provenance, fills nulls, keeps first conflicts, and recalculates completeness", () => {
    const result = deduplicateProducts([record("amazon", "A", "https://amazon.in/a", "Title", "Amazon", 60000), record("amazon", "A", "https://amazon.in/a", "Title", "Amazon", null)]);
    expect(result.records[0]?.product.price).toBe(60000); expect(result.records[0]?.provenance).toHaveLength(1); expect(result.records[0]?.product.dataCompleteness).toBeGreaterThan(0); expect(result.records[0] && ProductSchema.safeParse(result.records[0].product).success).toBe(true);
    const conflict = deduplicateProducts([record("amazon", "A", "https://amazon.in/a", "Title", "Amazon", 60000), record("google_shopping", "G", "https://amazon.in/a", "Title", "Amazon", 50000)]); expect(conflict.warnings.some((warning) => warning.includes("price"))).toBe(true); expect(conflict.records[0]?.product.price).toBe(60000);
  });
  it("preserves order, counts duplicates, and does not mutate inputs", () => {
    const input = [record("amazon", "A", "https://amazon.in/a"), record("amazon", "A", "https://amazon.in/a?tag=x"), record("flipkart", "F", "https://flipkart.com/f")]; const before = JSON.stringify(input); const result = deduplicateProducts(input); expect(result).toMatchObject({ inputCount: 3, outputCount: 2, duplicateCount: 1 }); expect(result.records[0]?.product.source).toBe("amazon"); expect(JSON.stringify(input)).toBe(before);
  });
});
