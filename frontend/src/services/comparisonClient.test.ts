import { describe, expect, it, vi, beforeEach } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import { fetchComparison, ComparisonClientError } from "./comparisonClient";
import type { ComparisonRequest } from "@buywise/contracts";
import API from "./api";

vi.mock("./api", () => ({ default: { post: vi.fn() } }));

const request = { products: fixture.products.slice(0, 2), requirements: fixture.requirements } as ComparisonRequest;

describe("comparison client", () => {
  beforeEach(() => vi.mocked(API.post).mockReset());

  it("sends one validated canonical comparison request", async () => {
    vi.mocked(API.post).mockResolvedValueOnce({ data: { comparisonId: "comparison", products: request.products, criteria: [], recommendation: { productId: null, summary: null, reasons: [], tradeoffs: [] }, warnings: [], generatedAt: "2026-08-02T00:00:00Z" } });
    const signal = new AbortController().signal;
    await fetchComparison(request, "api", signal);
    expect(API.post).toHaveBeenCalledOnce();
    expect(API.post).toHaveBeenCalledWith("/api/comparisons", request, { signal });
  });

  it("rejects malformed responses without mock fallback in API mode", async () => {
    vi.mocked(API.post).mockResolvedValueOnce({ data: { invalid: true } });
    await expect(fetchComparison(request, "api")).rejects.toMatchObject({ kind: "malformed-response" });
    expect(API.post).toHaveBeenCalledOnce();
  });

  it("uses the validated mock path without network access", async () => {
    const result = await fetchComparison(request, "mock");
    expect(result.products.map((product) => product.id)).toEqual(request.products.map((product) => product.id));
    expect(API.post).not.toHaveBeenCalled();
  });

  it("maps structured server errors safely", async () => {
    vi.mocked(API.post).mockRejectedValueOnce({ isAxiosError: true, response: { status: 400, data: { error: { code: "INVALID", message: "The comparison request is invalid.", requestId: "x", details: null } } } });
    await expect(fetchComparison(request, "api")).rejects.toBeInstanceOf(ComparisonClientError);
  });
});
