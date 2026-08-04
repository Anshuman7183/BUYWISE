import { describe, expect, it } from "vitest";
import {
  ProductSchema,
  RecommendationResponseSchema
} from "@buywise/contracts";
import { mapLegacyProducts } from "./productMapper";

const validLegacyProduct = {
  id: 42,
  name: "Sample laptop",
  source: "Sample Marketplace",
  price: 59990,
  rating: 4.2,
  reviewCount: 120,
  image: "https://example.com/laptop.jpg",
  buyUrl: "https://example.com/laptop"
};

describe("legacy product mapper", () => {
  it("maps a valid legacy product into a canonical product", () => {
    const result = mapLegacyProducts(
      [validLegacyProduct],
      "2026-08-02T00:00:00Z"
    );

    expect(result.warnings).toEqual([]);
    expect(result.products).toHaveLength(1);
    expect(ProductSchema.safeParse(result.products[0]).success).toBe(true);
    expect(result.products[0]).toMatchObject({
      id: "sample-marketplace-42",
      title: "Sample laptop",
      price: 59990,
      rating: 4.2,
      reviewCount: 120,
      imageUrl: "https://example.com/laptop.jpg",
      productUrl: "https://example.com/laptop"
    });
  });

  it("omits malformed products and does not fabricate factual fields", () => {
    const result = mapLegacyProducts([
      { ...validLegacyProduct, buyUrl: "not-a-url" },
      { ...validLegacyProduct, id: 43, price: undefined, rating: undefined, reviewCount: undefined }
    ]);

    expect(result.products).toHaveLength(1);
    expect(result.warnings).toHaveLength(1);
    expect(result.products[0]).toMatchObject({
      price: null,
      rating: null,
      reviewCount: null,
      imageUrl: "https://example.com/laptop.jpg"
    });
  });

  it("produces a response accepted by the canonical response schema", () => {
    const mapped = mapLegacyProducts([validLegacyProduct], "2026-08-02T00:00:00Z");
    const response = RecommendationResponseSchema.safeParse({
      requestId: "test-request",
      query: "sample laptop",
      requirements: {
        category: "laptop",
        budget: { min: null, max: null, currency: "INR" },
        intendedUses: [],
        priorities: [],
        constraints: []
      },
      products: mapped.products,
      summary: null,
      explanation: null,
      warnings: mapped.warnings,
      sources: [],
      generatedAt: "2026-08-02T00:00:00Z"
    });

    expect(response.success).toBe(true);
  });
});
