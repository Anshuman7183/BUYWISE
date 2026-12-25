import { describe, expect, it, vi } from "vitest";
import { createProductSource } from "./sourceFactory";
import { GoogleShoppingSource } from "./sources/googleShoppingSource";
import { MockProductSource } from "./sources/mockProductSource";
import { AmazonProductSource } from "./sources/amazonProductSource";
import type { ProductSearchRequest } from "./types";

const request: ProductSearchRequest = { query: "best laptop", requirements: { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] } };
const response = { shopping_results: [
  { product_id: "a1", title: "Amazon Laptop", source: "Amazon", extracted_price: 60000, extracted_old_price: 70000, rating: 4.5, reviews: 100, link: "https://example.com/a", product_link: "https://example.com/a/product", thumbnail: "https://example.com/a.jpg" },
  { product_id: "f1", title: "Flipkart Laptop", source: "Flipkart", extracted_price: 50000, rating: 4, reviews: 40, link: "https://example.com/f" }
] };

describe("product sources", () => {
  it("selects mock categories and respects limits without transport", async () => {
    const source = new MockProductSource();
    const result = await source.search({ ...request, limit: 1 });
    expect(result.products).toHaveLength(1);
    expect(result.products[0]?.merchant).toBe("Sample store");
    expect(result.products.every((product) => product.imageUrl === null)).toBe(true);
  });
  it("maps Google Shopping products and preserves merchants and prices", async () => {
    const transport = { get: vi.fn().mockResolvedValue(response) };
    const result = await new GoogleShoppingSource({ apiKey: "test" }, transport).search(request);
    expect(result.status).toBe("success");
    expect(result.products.map((p) => p.merchant)).toEqual(["Amazon", "Flipkart"]);
    expect(result.products[0]).toMatchObject({ price: 60000, originalPrice: 70000, rating: 4.5, reviewCount: 100, currency: null });
  });
  it("maps categorized Google Shopping results and documented old-price fields", async () => {
    const transport = { get: vi.fn().mockResolvedValue({ categorized_shopping_results: [{ shopping_results: [{ product_id: "c1", title: "Categorized laptop", source: "Amazon", extracted_price: 60000, extracted_old_price: 68000, product_link: "https://example.com/c" }] }] }) };
    const result = await new GoogleShoppingSource({ apiKey: "test" }, transport).search(request);
    expect(result.products[0]).toMatchObject({ title: "Categorized laptop", originalPrice: 68000, productPageUrl: "https://example.com/c" });
  });
  it("keeps missing facts null and marks malformed records partial", async () => {
    const transport = { get: vi.fn().mockResolvedValue({ shopping_results: [{ title: "Valid", source: "Amazon", link: "bad", extracted_price: "unknown", rating: "bad", reviews: "bad" }, { title: "" }, { source: "Amazon" }] }) };
    const result = await new GoogleShoppingSource({ apiKey: "test" }, transport).search(request);
    expect(result.status).toBe("partial");
    expect(result.products[0]).toMatchObject({ price: null, rating: null, reviewCount: null, productPageUrl: null });
  });
  it("returns success with no products for an empty valid response", async () => {
    const result = await new GoogleShoppingSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ shopping_results: [] }) }).search(request);
    expect(result).toMatchObject({ status: "success", products: [] });
  });
  it("fails safely for missing credentials, API errors, timeout, and cancellation", async () => {
    const missing = await new GoogleShoppingSource().search(request);
    expect(missing).toMatchObject({ status: "failed", products: [] });
    const apiError = await new GoogleShoppingSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ error: "bad key" }) }).search(request);
    expect(apiError.warnings[0]).toContain("provider encountered an error");
    const timeout = await new GoogleShoppingSource({ apiKey: "test" }, { get: vi.fn().mockRejectedValue({ code: "ECONNABORTED" }) }).search(request);
    expect(timeout.warnings[0]).toContain("timed out");
    const controller = new AbortController(); controller.abort();
    const cancelled = await new GoogleShoppingSource({ apiKey: "test" }, { get: vi.fn() }).search(request, { signal: controller.signal });
    expect(cancelled.warnings[0]).toContain("cancelled");
  });
  it("selects configured source implementations", () => {
    expect(createProductSource("mock")).toBeInstanceOf(MockProductSource);
    expect(createProductSource("google_shopping")).toBeInstanceOf(GoogleShoppingSource);
    expect(createProductSource("amazon")).toBeInstanceOf(AmazonProductSource);
  });
});
