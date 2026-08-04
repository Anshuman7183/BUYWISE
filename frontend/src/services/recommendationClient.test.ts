import { describe, expect, it, vi, beforeEach } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import { fetchRecommendation, RecommendationClientError } from "./recommendationClient";
import API from "./api";

vi.mock("./api", () => ({ default: { post: vi.fn() } }));

describe("canonical recommendation client", () => {
  beforeEach(() => vi.mocked(API.post).mockReset());

  it("sends and validates the canonical API response", async () => {
    vi.mocked(API.post).mockResolvedValueOnce({ data: fixture });
    const signal = new AbortController().signal;
    const result = await fetchRecommendation("sample laptop", "api", signal);
    expect(API.post).toHaveBeenCalledWith("/api/recommendations", { query: "sample laptop" }, { signal });
    expect(result.products.length).toBeGreaterThan(0);
  });

  it("rejects malformed responses safely", async () => {
    vi.mocked(API.post).mockResolvedValueOnce({ data: { products: [] } });
    await expect(fetchRecommendation("laptop", "api")).rejects.toMatchObject({ kind: "malformed-response" });
  });

  it("maps structured server failures without exposing transport details", async () => {
    vi.mocked(API.post).mockRejectedValueOnce({ isAxiosError: true, response: { status: 500, data: { error: { code: "FAILED", message: "Unable to generate recommendations.", requestId: "x", details: null } } } });
    await expect(fetchRecommendation("laptop", "api")).rejects.toBeInstanceOf(RecommendationClientError);
  });
});
