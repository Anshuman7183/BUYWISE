/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Product } from "@buywise/contracts";
import { RecommendationOverview, ProductExplanation } from "./index";
import { RecommendationGrid } from "../recommendations/RecommendationGrid";

const product = (id: string, title: string): Product => ({ id, canonicalKey: id, title, brand: null, model: null, category: "laptop", source: "mock", merchant: "Sample", seller: null, price: null, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: {}, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.1 });

describe("grounded recommendation explanations", () => {
  afterEach(() => cleanup());
  it("renders an overview only when supplied", () => {
    const { rerender } = render(<RecommendationOverview explanation={{ overview: "Fits the requested brief.", products: [] }} />);
    expect(screen.getByRole("heading", { name: "How these recommendations fit" })).toBeTruthy();
    rerender(<RecommendationOverview explanation={null} />);
    expect(screen.queryByRole("heading", { name: "How these recommendations fit" })).toBeNull();
  });

  it("matches explanations by product ID and preserves product order", () => {
    render(<RecommendationGrid products={[product("one", "First"), product("two", "Second")]} explanations={new Map([["two", { productId: "two", summary: "Second explanation", strengths: [], tradeoffs: [] }]])} selectedIds={new Set()} onCompare={() => undefined} />);
    const cards = screen.getAllByRole("article");
    expect(cards[0]?.textContent).toContain("First");
    expect(cards[0]?.textContent).not.toContain("Second explanation");
    expect(cards[1]?.textContent).toContain("Second explanation");
  });

  it("renders labelled lists and defensively removes duplicate strings", () => {
    render(<ProductExplanation productTitle="Sample laptop" explanation={{ productId: "one", summary: "<script>safe text</script>", strengths: ["Fast", "Fast"], tradeoffs: ["Unknown battery", "Unknown battery"] }} />);
    expect(screen.getByText("Strengths")).toBeTruthy();
    expect(screen.getByText("Trade-offs")).toBeTruthy();
    expect(screen.getAllByText("Fast")).toHaveLength(1);
    expect(screen.getAllByText("Unknown battery")).toHaveLength(1);
    expect(screen.getByText("<script>safe text</script>")).toBeTruthy();
    expect(document.querySelector("script")).toBeNull();
  });

  it("omits empty explanation sections", () => {
    render(<ProductExplanation productTitle="Sample laptop" explanation={{ productId: "one", summary: "Summary only", strengths: [], tradeoffs: [] }} />);
    expect(screen.getByText("Summary only")).toBeTruthy();
    expect(screen.queryByText("Strengths")).toBeNull();
    expect(screen.queryByText("Trade-offs")).toBeNull();
  });
});
