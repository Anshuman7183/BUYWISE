import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createRecommendationsRouter } from "../routes/recommendations";
import { RequirementParsingService } from "../services/requirementParsingService";
import { MockLLMProvider } from "../llm/providers/mockProvider";
import { ProductSourceOrchestrator, type ProductCandidate, type ProductSource } from "../productSources";
import { ProductPipelineService } from "./productPipelineService";

const app = express().use(express.json()).use("/api/recommendations", createRecommendationsRouter(new RequirementParsingService(new MockLLMProvider())));
const ask = async (query: string) => (await request(app).post("/api/recommendations").send({ query })).body;

const candidate = (title: string, price: number | null): ProductCandidate => ({ sourceId: title, title, merchant: "Shop", price, originalPrice: null, currency: "INR", rating: 4, reviewCount: 10, merchantUrl: null, productPageUrl: `https://example.com/${encodeURIComponent(title)}`, imageUrl: null, delivery: null, snippet: null });
const liveSource = (products: ProductCandidate[]): ProductSource => ({ name: "shopify_catalog", search: async () => ({ source: "shopify_catalog", status: "success", products, warnings: [], durationMs: 1 }) });
const run = (products: ProductCandidate[], productTerms: string[], max: number | null = null, min: number | null = null) =>
  new ProductPipelineService({ orchestrator: new ProductSourceOrchestrator([liveSource(products)]) }).process({ query: productTerms[0] ?? "something", requirements: { category: null, productTerms, budget: { min, max, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] } });

describe("unknown category", () => {
  it.each(["Which water bottle should I buy under 500", "Suggest something nice", "laptop bag under 2000"])("returns no products instead of laptops: %s", async (query) => {
    const body = await ask(query);
    expect(body.products).toEqual([]);
    expect(body.slightlyOverBudget ?? []).toEqual([]);
    expect(body.warnings.join(" ")).toMatch(/demo doesn't cover|couldn't tell/i);
  });
});

describe("budget is a limit", () => {
  it("never lists a product above the maximum", async () => {
    const body = await ask("Best laptop for coding under 60000");
    expect(body.products.length).toBeGreaterThan(0);
    expect(body.products.every((p: { price: number }) => p.price <= 60000)).toBe(true);
    expect(body.slightlyOverBudget.map((p: { price: number }) => p.price)).toEqual([62990]);
  });
  it("shows up to 10% over separately and drops the rest", async () => {
    const result = await run([candidate("Power Bank A", 1000), candidate("Power Bank B", 1100), candidate("Power Bank C", 1101), candidate("Power Bank D", null)], ["power bank"], 1000);
    expect(result.records.map((r) => r.product.title)).toEqual(["Power Bank A"]);
    expect(result.slightlyOverRecords!.map((r) => r.product.title)).toEqual(["Power Bank B"]);
    expect(result.warnings.join(" ")).toMatch(/above your budget/i);
    expect(result.warnings.join(" ")).toMatch(/no listed price/i);
  });
});

describe("minimum budget is a limit", () => {
  it("leaves out cheaper products and says how many", async () => {
    const result = await run([candidate("Power Bank A", 400), candidate("Power Bank B", 499), candidate("Power Bank C", 500), candidate("Power Bank D", 900)], ["power bank"], 1000, 500);
    expect(result.records.map((r) => r.product.title).sort()).toEqual(["Power Bank C", "Power Bank D"]);
    expect(result.warnings.join(" ")).toMatch(/2 results below your minimum of ₹500 were left out/);
  });
  it.each(["earbuds above 1500", "earbuds over Rs 1.5k", "earbuds at least ₹1,500", "earbuds between 1500 and 3000"])("is read from: %s", async (query) => {
    expect((await new MockLLMProvider().parseRequirements(query)).budget.min).toBe(1500);
  });
});

describe("products must match the request", () => {
  it.each([
    [["mixer grinder"], ["500W Mixer Grinder with 4 Jars", "Juicer Mixer Grinder"], ["Replacement Jar for Mixer Grinder", "Mixer Grinder Cover", "Electric Kettle"]],
    [["earbuds"], ["Wireless Earbuds with Charging Case", "Boat TWS Earbuds, 40H"], ["Silicone Case for Earbuds", "Earbuds Cleaning Kit", "Bluetooth Speaker"]],
    [["laptop"], ["HP 15 Laptop 16GB"], ["Laptop Backpack 30L", "Aluminium Laptop Stand", "Sticker pack for laptop"]],
    [["laptop bag", "bag"], ["Laptop Bag 15.6 inch"], ["Leather Hand Bag", "Gym Bag"]],
    [["mixer grinder", "mixer", "grinder"], ["Mixer Grinder 750W"], ["Coffee Grinder", "Hand Mixer"]],
    [["backpack"], ["Laptop Backpack 30L", "Travel Backpacks Combo"], ["Backpack Rain Cover"]]
  ])("%s", async (terms, wanted, unwanted) => {
    const result = await run([...wanted, ...unwanted].map((title) => candidate(title, 500)), terms);
    expect(result.records.map((r) => r.product.title).sort()).toEqual([...wanted].sort());
  });
  it("respects who it is for, and leaves out used goods", async () => {
    const service = new ProductPipelineService({ orchestrator: new ProductSourceOrchestrator([liveSource(["Trimmer for Men", "Trimmer for Women", "Refurbished Trimmer"].map((title) => candidate(title, 500)))]) });
    const result = await service.process({ query: "trimmer for men", requirements: { category: null, productTerms: ["trimmer"], budget: { min: null, max: null, currency: "INR" }, intendedUses: [], priorities: [], constraints: ["for men"] } });
    expect(result.records.map((r) => r.product.title)).toEqual(["Trimmer for Men"]);
  });
  it("recommends nothing when the request names no product", async () => {
    const result = await run([candidate("Anything", 100)], []);
    expect(result.records).toEqual([]);
    expect(result.warnings.join(" ")).toMatch(/couldn't tell/i);
  });
});
