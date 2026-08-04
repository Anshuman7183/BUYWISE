import { describe, expect, it, vi } from "vitest";
import { AmazonProductSource } from "./sources/amazonProductSource";
import type { ProductSearchRequest } from "./types";

const request: ProductSearchRequest = { query: "laptop", requirements: { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] } };
const success = { organic_results: [
  { asin: "B0ABC123", title: "Amazon Sample Laptop", link: "https://example.com/a", thumbnail: "https://example.com/a.jpg", extracted_price: 60000, extracted_original_price: 70000, rating: 4.5, reviews: 100, availability: "In stock", delivery: "Sample delivery" },
  { asin: "B0DEF456", title: "Another Sample", link: "https://example.com/b", extracted_price: 50000, rating: 4, reviews: 40 }
] };

describe("AmazonProductSource", () => {
  it("maps ASINs, Amazon merchant, prices, ratings, and limits", async () => {
    const get = vi.fn().mockResolvedValue(success);
    const result = await new AmazonProductSource({ apiKey: "test" }, { get }).search({ ...request, limit: 1 });
    expect(get).toHaveBeenCalledOnce();
    expect(result.status).toBe("success");
    expect(result.products).toHaveLength(1);
    expect(result.products[0]).toMatchObject({ sourceId: "B0ABC123", merchant: "Amazon", price: 60000, originalPrice: 70000, rating: 4.5, reviewCount: 100, currency: null });
  });
  it("supports clean links, old prices, delivery arrays, and stock", async () => {
    const result = await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ organic_results: [{ asin: "B0CLEAN", title: "Clean link", link_clean: "https://www.amazon.in/dp/B0CLEAN", link: "https://www.amazon.in/dp/B0CLEAN?tag=tracking", extracted_price: 60000, extracted_old_price: 65000, delivery: ["Tomorrow", "Free delivery"], stock: "In Stock" }] }) }).search(request);
    expect(result.products[0]).toMatchObject({ productPageUrl: "https://www.amazon.in/dp/B0CLEAN", originalPrice: 65000, delivery: "Tomorrow · Free delivery", availability: "In Stock" });
  });
  it("keeps missing facts null and invalid URLs null", async () => {
    const result = await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ organic_results: [{ asin: "B0X", title: "Missing", link: "bad", thumbnail: "javascript:bad", extracted_price: "unknown", rating: "bad", reviews: "bad" }, { asin: "B0Y" }] }) }).search(request);
    expect(result.status).toBe("partial");
    expect(result.products[0]).toMatchObject({ price: null, rating: null, reviewCount: null, productPageUrl: null, imageUrl: null });
  });
  it("returns successful empty results", async () => {
    const result = await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ organic_results: [] }) }).search(request);
    expect(result).toMatchObject({ status: "success", products: [] });
  });
  it("handles missing keys, API errors, timeout, and cancellation safely", async () => {
    expect((await new AmazonProductSource().search(request)).status).toBe("failed");
    expect((await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn().mockResolvedValue({ error: "bad" }) }).search(request)).warnings[0]).toContain("provider encountered an error");
    expect((await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn().mockRejectedValue({ code: "ETIMEDOUT" }) }).search(request)).warnings[0]).toContain("timed out");
    const controller = new AbortController(); controller.abort();
    expect((await new AmazonProductSource({ apiKey: "test" }, { get: vi.fn() }).search(request, { signal: controller.signal })).warnings[0]).toContain("cancelled");
  });
});
