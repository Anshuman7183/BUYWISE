import express from "express";
import request from "supertest";
import { describe, expect, it, vi, beforeEach } from "vitest";
import { RecommendationResponseSchema, type Product } from "@buywise/contracts";
import { createRecommendationsRouter } from "./recommendations";
import type { CanonicalGraphExecutor } from "../services/recommendationService";
import type { RequirementParsingService } from "../services/requirementParsingService";

const requirements = {
  category: "laptop",
  budget: { min: null, max: 70000, currency: "INR" as const },
  intendedUses: ["coding", "gaming"],
  priorities: [],
  constraints: []
};

const product = (id: string, title: string): Product => ({
  id,
  canonicalKey: `amazon|${id}`,
  title,
  brand: null,
  model: null,
  category: "laptop",
  source: "mock",
  merchant: "Amazon",
  seller: null,
  price: 65000,
  originalPrice: null,
  currency: "INR",
  rating: 4.5,
  reviewCount: 100,
  availability: null,
  imageUrl: "https://sample.invalid/image.jpg",
  productUrl: `https://sample.invalid/${id}`,
  specifications: {},
  fetchedAt: "2025-01-01T00:00:00.000Z",
  dataCompleteness: 0.8
});

const parserMock = vi.fn();
const parser = { parse: parserMock } as unknown as RequirementParsingService;
const graphMock = vi.fn();
const graph: CanonicalGraphExecutor = { invoke: graphMock };
const app = express().use(express.json()).use("/api/recommendations", createRecommendationsRouter(parser, graph));

beforeEach(() => {
  parserMock.mockResolvedValue({ requirements, provider: "mock", usedFallback: false, durationMs: 2 });
  graphMock.mockResolvedValue({
    products: [product("two", "Second"), product("one", "First")],
    rankedProductRecords: [],
    sources: [{ name: "mock", status: "success", productCount: 2, message: null }],
    warnings: ["pipeline warning"],
    productPipelineStatus: "success"
  });
});

describe("canonical recommendation route", () => {
  it("returns a structured 400 error for an invalid query", async () => {
    const response = await request(app).post("/api/recommendations").send({ query: "   " });
    expect(response.status).toBe(400);
    expect(response.body).toMatchObject({ error: { code: "INVALID_REQUEST", requestId: expect.any(String), details: null } });
    expect(graphMock).not.toHaveBeenCalled();
  });

  it("invokes the canonical pipeline once with validated requirements and preserves ranked order", async () => {
    const query = "Best laptop under ₹70000 for coding and gaming";
    const response = await request(app).post("/api/recommendations").send({ query });
    expect(response.status).toBe(200);
    expect(parserMock).toHaveBeenCalledWith(query);
    expect(graphMock).toHaveBeenCalledTimes(1);
    expect(graphMock).toHaveBeenCalledWith({ query, requirements }, { signal: expect.any(AbortSignal) });
    expect(response.body.products.map((item: Product) => item.id)).toEqual(["two", "one"]);
    expect(response.body.sources).toEqual([{ name: "mock", status: "success", productCount: 2, message: null }]);
    expect(response.body.warnings).toEqual(["pipeline warning"]);
    expect(response.body.products[0].ranking).toBeUndefined();
    expect(RecommendationResponseSchema.safeParse(response.body).success).toBe(true);
  });

  it("preserves parser fallback and pipeline warnings without duplicates", async () => {
    parserMock.mockResolvedValueOnce({ requirements, provider: "mock", usedFallback: true, errorCode: "LLM_UNAVAILABLE", durationMs: 1 });
    graphMock.mockResolvedValueOnce({ products: [], rankedProductRecords: [], sources: [], warnings: ["pipeline warning", "pipeline warning"], productPipelineStatus: "failed" });
    const response = await request(app).post("/api/recommendations").send({ query: "laptop" });
    expect(response.status).toBe(200);
    expect(response.body.warnings).toEqual(["Understanding is limited right now: simple rules are reading your request, so it may miss part of what you asked.", "pipeline warning"]);
  });

  it.each([
    ["partial", [product("one", "One")], 200],
    ["failed", [], 200],
    ["success", [], 200]
  ] as const)("returns HTTP 200 for a %s pipeline result", async (status, products, expectedStatus) => {
    graphMock.mockResolvedValueOnce({ products, rankedProductRecords: [], sources: [{ name: "mock", status: status === "success" ? "success" : "failed", productCount: products.length, message: status === "success" ? null : "unavailable" }], warnings: status === "success" ? [] : ["source unavailable"], productPipelineStatus: status });
    const response = await request(app).post("/api/recommendations").send({ query: "laptop" });
    expect(response.status).toBe(expectedStatus);
    expect(response.body.products).toHaveLength(products.length);
  });

  it("returns grounded explanations without ranking diagnostics", async () => {
    graphMock.mockResolvedValueOnce({
      products: [product("one", "One"), product("two", "Two")], rankedProductRecords: [],
      sources: [{ name: "mock", status: "success", productCount: 2, message: null }], warnings: [], productPipelineStatus: "success",
      recommendationExplanation: { overview: "Grounded overview", products: [{ productId: "one", summary: "Grounded summary", strengths: ["Known rating"], tradeoffs: [] }] },
      explanationProvider: "mock", explanationFallbackUsed: false, explanationDurationMs: 1
    });
    const response = await request(app).post("/api/recommendations").send({ query: "laptop" });
    expect(response.status).toBe(200);
    expect(response.body.explanation).toEqual({ overview: "Grounded overview", products: [{ productId: "one", summary: "Grounded summary", strengths: ["Known rating"], tradeoffs: [] }] });
    expect(JSON.stringify(response.body)).not.toContain("ranking");
    expect(RecommendationResponseSchema.safeParse(response.body).success).toBe(true);
  });

  it("returns a structured 500 when graph execution is unrecoverable", async () => {
    graphMock.mockRejectedValueOnce(new Error("internal"));
    const response = await request(app).post("/api/recommendations").send({ query: "laptop" });
    expect(response.status).toBe(500);
    expect(response.body.error).toMatchObject({ code: "RECOMMENDATION_FAILED", details: null, requestId: expect.any(String) });
  });
});
