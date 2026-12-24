import { describe, expect, it } from "vitest";
import { RecommendationResponseSchema } from "@buywise/contracts";
import {
  mapCanonicalProduct,
  mapRecommendationResponse
} from "./recommendationAdapter";

const canonicalProduct = {
  id: "sample-marketplace-42",
  canonicalKey: "sample-marketplace|42|sample-laptop|https-example-com-laptop",
  title: "Sample laptop",
  brand: null,
  model: null,
  category: "laptop",
  source: "Sample Marketplace",
  merchant: "Sample Marketplace",
  seller: null,
  price: null,
  originalPrice: null,
  currency: "INR" as const,
  rating: null,
  reviewCount: null,
  availability: null,
  imageUrl: null,
  productUrl: "https://example.com/laptop",
  specifications: {},
  fetchedAt: "2026-08-02T00:00:00Z",
  dataCompleteness: 0.1
};

describe("recommendation boundary adapter", () => {
  it("parses a valid canonical response and maps its product safely", () => {
    const parsed = RecommendationResponseSchema.parse({
      requestId: "test-request",
      query: "sample laptop",
      requirements: {
        category: "laptop",
        budget: { min: null, max: null, currency: "INR" },
        intendedUses: [],
        priorities: [],
        constraints: []
      },
      products: [canonicalProduct],
      summary: "Sample summary",
      explanation: null,
      warnings: [],
      sources: [],
      generatedAt: "2026-08-02T00:00:00Z"
    });
    const mapped = mapRecommendationResponse(parsed);

    expect(mapped[0]).toMatchObject({
      id: "sample-marketplace-42",
      name: "Sample laptop",
      price: null,
      rating: null,
      reviewCount: null,
      image: undefined,
      buyUrl: "https://example.com/laptop",
      aiRecommendation: "Sample summary"
    });
  });

  it("rejects a malformed canonical response", () => {
    const result = RecommendationResponseSchema.safeParse({
      requestId: "test-request",
      query: "sample laptop",
      products: []
    });

    expect(result.success).toBe(false);
  });

  it("maps a canonical product directly without inventing nullable facts", () => {
    const mapped = mapCanonicalProduct(canonicalProduct);

    expect(mapped.price).toBeNull();
    expect(mapped.rating).toBeNull();
    expect(mapped.reviewCount).toBeNull();
    expect(mapped.id).toBe(canonicalProduct.id);
  });
});
