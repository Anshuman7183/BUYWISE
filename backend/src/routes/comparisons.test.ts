import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { type Product } from "@buywise/contracts";
import { createComparisonsRouter } from "./comparisons";

const product = (id: string): Product => ({ id, canonicalKey: id, title: id, brand: null, model: null, category: "laptop", source: "mock", merchant: "Sample", seller: null, price: 50000, originalPrice: null, currency: "INR", rating: 4, reviewCount: 10, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: {}, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.8 });
const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };

describe("comparison route", () => {
  it("returns a validated response and invokes the executor once", async () => {
    const executor = vi.fn((products: Product[]) => ({ comparisonId: "comparison", products, criteria: [], recommendation: { productId: null, summary: null, reasons: [], tradeoffs: [] }, warnings: [], generatedAt: "2026-08-03T00:00:00Z" }));
    const app = express().use(express.json()).use("/api/comparisons", createComparisonsRouter(executor));
    const response = await request(app).post("/api/comparisons").send({ products: [product("one"), product("two")], requirements });
    expect(response.status).toBe(200); expect(executor).toHaveBeenCalledTimes(1); expect(response.body.products.map((item: Product) => item.id)).toEqual(["one", "two"]);
  });
  it("returns structured 400 for invalid requests and 500 for executor failures", async () => {
    const failing = vi.fn(() => { throw new Error("internal"); }); const app = express().use(express.json()).use("/api/comparisons", createComparisonsRouter(failing));
    const invalid = await request(app).post("/api/comparisons").send({ products: [], requirements }); expect(invalid.status).toBe(400); expect(invalid.body.error.details).toBeNull();
    const failed = await request(app).post("/api/comparisons").send({ products: [product("one"), product("two")], requirements }); expect(failed.status).toBe(500); expect(failed.body.error.details).toBeNull();
  });
});
