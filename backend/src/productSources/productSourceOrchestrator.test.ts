import { describe, expect, it } from "vitest";
import { parseProductSourceProviders } from "../config/env";
import { ProductOrchestrationError, ProductSourceOrchestrator } from "./productSourceOrchestrator";
import { toRecommendationSourceMetadata } from "./sourceMetadata";
import type { ProductCandidate, ProductSearchRequest, ProductSource } from "./types";

const request: ProductSearchRequest = { query: "laptop", requirements: { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] }, limit: 3 };
const product = (id: string): ProductCandidate => ({ sourceId: id, title: `Product ${id}`, merchant: "Sample", price: null, originalPrice: null, currency: null, rating: null, reviewCount: null, merchantUrl: null, productPageUrl: null, imageUrl: null, delivery: null, snippet: null });
const source = (name: string, result: Partial<Awaited<ReturnType<ProductSource["search"]>>> = {}): ProductSource => ({ name, search: async () => ({ source: name, status: "success", products: [product(name)], warnings: [], durationMs: 1, ...result }) });

describe("ProductSourceOrchestrator", () => {
  it("runs sources concurrently, preserves order, combines products, and limits output", async () => {
    let active = 0; let maxActive = 0;
    const delayed = (name: string): ProductSource => ({ name, search: async () => { active++; maxActive = Math.max(maxActive, active); await new Promise((resolve) => setTimeout(resolve, 20)); active--; return { source: name, status: "success", products: [product(name)], warnings: [], durationMs: 20 }; } });
    const result = await new ProductSourceOrchestrator([delayed("first"), delayed("second")]).search(request);
    expect(maxActive).toBe(2); expect(result.sources.map((item) => item.name)).toEqual(["first", "second"]); expect(result.products).toHaveLength(2);
  });
  it("preserves products when one source fails or is partial", async () => {
    const result = await new ProductSourceOrchestrator([source("ok"), source("failed", { status: "failed", products: [], warnings: ["Unavailable"] }), source("partial", { status: "partial", warnings: ["One omitted"] })]).search(request);
    expect(result.status).toBe("partial"); expect(result.products.map((item) => item.sourceId)).toEqual(["ok", "partial"]); expect(result.warnings).toContain("Unavailable");
  });
  it("returns failed empty output when all sources fail and success empty when all are empty", async () => {
    expect((await new ProductSourceOrchestrator([source("a", { status: "failed", products: [] }), source("b", { status: "failed", products: [] })]).search(request)).status).toBe("failed");
    expect((await new ProductSourceOrchestrator([source("a", { products: [] }), source("b", { products: [] })]).search(request)).status).toBe("success");
  });
  it("handles cancellation and overall timeout distinctly", async () => {
    const slow: ProductSource = { name: "slow", search: async () => new Promise(() => undefined) };
    const controller = new AbortController(); const cancelled = new ProductSourceOrchestrator([slow]).search(request, { signal: controller.signal }); controller.abort(); await expect(cancelled).rejects.toMatchObject({ code: "PRODUCT_SOURCE_CANCELLED" });
    await expect(new ProductSourceOrchestrator([slow]).search(request, { timeoutMs: 5 })).rejects.toMatchObject({ code: "PRODUCT_SOURCE_TIMEOUT" });
  });
  it("normalizes configured providers and maps canonical metadata", () => {
    expect(parseProductSourceProviders(" amazon, mock, amazon, unsupported ")).toEqual({ providers: ["amazon", "mock"], warnings: ["Unsupported product source 'unsupported' was ignored."] });
    expect(parseProductSourceProviders(undefined, undefined).providers).toEqual(["mock"]);
    expect(toRecommendationSourceMetadata({ name: "amazon", status: "partial", productCount: 2, warnings: ["Some data omitted"], durationMs: 3 })).toEqual({ name: "amazon", status: "partial", productCount: 2, message: "Some data omitted" });
  });
});
