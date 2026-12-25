/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { ParsedRequirements, Product, RecommendationResponse } from "@buywise/contracts";
import { Results } from "./Results";

const sample: Product = { id: "s", canonicalKey: "s", title: "Zentro Mix 500 Mixer Grinder", brand: null, model: null, category: "mixer", source: "mock", merchant: "Sample store", seller: null, price: 1499, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: "https://sample.invalid/s", specifications: {}, fetchedAt: "2026-08-02T00:00:00Z", dataCompleteness: 0.5 };
const show = (query: string, read: Partial<ParsedRequirements>, max: number | null, extra: Partial<RecommendationResponse> = {}) => render(<Results
  response={{ requestId: "r", query, reader: "gemini", requirements: { category: null, intendedUses: [], priorities: [], constraints: [], ...read, budget: { min: null, max, currency: "INR" } }, products: [sample], summary: null, explanation: null, warnings: [], sources: [{ name: "mock", status: "success", productCount: 1, message: null }], generatedAt: "2026-08-02T00:00:00Z", ...extra }}
  selectedIds={new Set()} onCompare={() => {}} onSearch={() => {}} onRetry={() => {}} />);
const links = () => screen.queryAllByRole("link", { name: /opens in a new tab/ }) as HTMLAnchorElement[];
const searches = () => links().map((link) => { const { searchParams } = new URL(link.href); return searchParams.get("k") ?? searchParams.get("q"); });

describe("links to find real products", () => {
  afterEach(cleanup);

  it("links to the three sites in alphabetical order, safely, in a new tab", () => {
    show("mixer grinder under 5000", { productTerms: ["mixer grinder"] }, 5000);
    expect(links().map((link) => link.firstChild!.textContent)).toEqual(["Amazon.in", "Flipkart", "Google Shopping"]);
    expect(links().map((link) => link.href)).toEqual([
      "https://www.amazon.in/s?k=mixer+grinder+under+5000",
      "https://www.flipkart.com/search?q=mixer+grinder+under+5000",
      "https://www.google.com/search?tbm=shop&q=mixer+grinder+under+5000"
    ]);
    expect(links().every((link) => link.target === "_blank" && link.rel === "noopener noreferrer")).toBe(true);
    expect(screen.getByText(/These are samples\. Find real ones:/)).toBeTruthy();
    expect(screen.getByText(/BUYWISE doesn’t check those results/)).toBeTruthy();
    expect(links().some((link) => /zentro/i.test(link.href))).toBe(false);
  });

  it("uses what Gemini read from a Hinglish request, without the uses it guessed", () => {
    show("mummy ke liye 5000 ke andar mixer grinder", { productTerms: ["mixer grinder"], constraints: ["for mother"], intendedUses: ["kitchen grinding"] }, 5000);
    expect(searches()).toEqual(Array(3).fill("mixer grinder for mother under 5000"));
  });

  it("does not repeat a must-have that is already in the product", () => {
    show("1.5 ton split AC under 45000", { productTerms: ["split ac"], constraints: ["1.5 ton", "split type"] }, 45000);
    expect(searches()[0]).toBe("split ac 1.5 ton under 45000");
  });

  it("keeps special characters inside the search", () => {
    const product = "पानी की बोतल & cup?x=1#\"><b>";
    show("x", { productTerms: [product] }, null);
    expect(searches()).toEqual(Array(3).fill(product));
    expect(links().map((link) => new URL(link.href).hash)).toEqual(["", "", ""]);
    expect([...new URL(links()[2]!.href).searchParams.keys()]).toEqual(["tbm", "q"]);
  });

  it("appears for a product the demo doesn't cover, without calling anything a sample", () => {
    show("water bottle", { productTerms: ["water bottle"] }, null, { products: [], demoExamples: ["kettle under 1000"] });
    expect(searches()[0]).toBe("water bottle");
    expect(screen.queryByText(/These are samples/)).toBeNull();
  });

  const tooLow = ["₹5 is too low for a water bottle, so nothing is recommended. Try a higher budget."];
  it.each([
    ["a declined request", { productTerms: [] }, null, { products: [], sources: [] }],
    ["a budget that is too low", { productTerms: ["water bottle"] }, 5, { products: [], warnings: tooLow }],
    ["a low budget for something not covered", { productTerms: ["water bottle"] }, 5, { products: [], warnings: tooLow, demoExamples: ["kettle under 1000"] }],
    ["live products", { productTerms: ["mixer grinder"] }, 5000, { products: [{ ...sample, source: "shopify_catalog" }], sources: [{ name: "shopify_catalog", status: "success" as const, productCount: 1, message: null }] }]
  ])("is not shown for %s", (_case, read, max, extra) => {
    show("anything", read, max, extra);
    expect(links()).toEqual([]);
  });
});
