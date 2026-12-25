/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { Product, RecommendationResponse } from "@buywise/contracts";
import { RecommendationClientError } from "../../services/recommendationClient";
import { RequestError } from "./RequestError";
import { Results } from "./Results";

const product = (id: string, price: number, extra: Partial<Product> = {}): Product => ({ id, canonicalKey: id, title: `${id} Laptop`, brand: null, model: null, category: "laptop", source: "mock", merchant: "Sample store", seller: null, price, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: `https://sample.invalid/${id}`, specifications: { RAM: "16 GB" }, fetchedAt: "2026-08-02T00:00:00Z", dataCompleteness: 0.5, ...extra });
const source = { name: "mock", status: "success" as const, productCount: 3, message: null };
const response = (extra: Partial<RecommendationResponse>): RecommendationResponse => ({ requestId: "r", query: "laptop under 70000", requirements: { category: "laptop", productTerms: ["laptop"], budget: { min: null, max: 70000, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] }, products: [], summary: null, explanation: null, warnings: [], sources: [source], generatedAt: "2026-08-02T00:00:00Z", ...extra });
const show = (extra: Partial<RecommendationResponse>) => {
  const onSearch = vi.fn(); const onRetry = vi.fn();
  render(<Results response={response(extra)} selectedIds={new Set()} onCompare={() => {}} onSearch={onSearch} onRetry={onRetry} />);
  return { onSearch, onRetry };
};

describe("results", () => {
  afterEach(cleanup);

  it("shows the top pick, best value, reasons, trade-offs and unchecked wishes", () => {
    show({
      products: [product("Top", 62990), product("Mid", 54990), product("Value", 48990, { bestValue: "₹14,000 less than the top pick, with 16 GB RAM" })],
      explanation: { overview: "x", products: [{ productId: "Top", summary: "s", strengths: ["16 GB RAM, the highest in your budget"], tradeoffs: ["Costs ₹34,000 more"] }, { productId: "Mid", summary: "s", strengths: ["16 GB RAM"], tradeoffs: ["Costs ₹9,000 more", "The highest storage in your budget is 1 TB"] }] },
      warnings: ["The sample data can't check: quiet."]
    });
    const [top, value, other] = screen.getAllByRole("article");
    expect(within(top!).getByText("Top pick")).toBeTruthy();
    expect(within(top!).getByText("Costs ₹34,000 more")).toBeTruthy();
    expect(within(value!).getByText("Best value")).toBeTruthy();
    expect(within(value!).getByText("₹14,000 less than the top pick, with 16 GB RAM")).toBeTruthy();
    expect(within(other!).getByText("The highest storage in your budget is 1 TB")).toBeTruthy();
    expect(screen.getByRole("heading", { name: "3 sample options fit" })).toBeTruthy();
    expect(screen.getByText("The sample data can't check: quiet.")).toBeTruthy();
  });

  it("keeps near misses apart and says what each one misses", () => {
    show({ closeMatches: [product("Close", 60000, { doesNotMatch: "not 16 GB" })], slightlyOverBudget: [product("Over", 71990)] });
    expect(screen.getByRole("heading", { name: "Nothing fits everything you asked for" })).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "Close, but doesn’t match" })).getByText("Doesn’t match: not 16 GB")).toBeTruthy();
    expect(within(screen.getByRole("region", { name: "A little over your budget" })).getByText("₹1,990 over your budget")).toBeTruthy();
    expect(screen.queryByText("Top pick")).toBeNull();
  });

  it("declines with something to try next", () => {
    const { onSearch } = show({ sources: [], requirements: { ...response({}).requirements, category: null, productTerms: [], budget: { min: null, max: null, currency: "INR" } } });
    expect(screen.getByRole("heading", { name: "Nothing to recommend for that" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "laptop under 70000 for coding" }));
    expect(onSearch).toHaveBeenCalledWith("laptop under 70000 for coding");
  });

  it("offers covered examples when the demo has no samples", () => {
    const { onSearch } = show({ demoExamples: ["electric kettle under 1000"] });
    fireEvent.click(screen.getByRole("button", { name: "electric kettle under 1000" }));
    expect(onSearch).toHaveBeenCalledWith("electric kettle under 1000");
  });

  it("explains a budget that is too low", () => {
    const { onSearch } = show({ warnings: ["₹5,000 is too low for a laptop, so nothing is recommended. Try a higher budget."] });
    expect(screen.getByRole("heading", { name: "That budget is too low" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "See every laptop" }));
    expect(onSearch).toHaveBeenCalledWith("laptop");
  });

  it("does not blame the request when the product search fails", () => {
    const { onRetry } = show({ sources: [{ ...source, status: "failed" }] });
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalled();
  });
});

describe("request errors", () => {
  afterEach(cleanup);
  it.each([["limit", "The free limit has been reached"], ["connection", "The server didn’t answer"], ["server", "Something went wrong on the server"]] as const)("explains %s", (kind, title) => {
    render(<RequestError error={new RecommendationClientError(kind, "Too many requests.")} onRetry={() => {}} onHome={() => {}} />);
    expect(screen.getByRole("alert", { name: title })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
