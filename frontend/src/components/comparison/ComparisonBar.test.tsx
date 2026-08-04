/** @vitest-environment jsdom */
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { Product } from "@buywise/contracts";
import { ComparisonBar } from "./ComparisonBar";

const product: Product = {
  id: "comparison-one", canonicalKey: "comparison-one", title: "Comparison laptop", brand: null, model: null, category: "laptop", source: "sample", merchant: "sample", seller: null, price: null, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: "https://example.com/comparison-one", specifications: {}, fetchedAt: "2026-08-02T00:00:00Z", dataCompleteness: 0
};

describe("ComparisonBar", () => {
  it("supports removing a selected product and clearing selection", () => {
    const onRemove = vi.fn();
    const onClear = vi.fn();
    render(<ComparisonBar products={[product]} onRemove={onRemove} onClear={onClear} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Comparison laptop from comparison" }));
    fireEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(onRemove).toHaveBeenCalledWith("comparison-one");
    expect(onClear).toHaveBeenCalledOnce();
    expect((screen.getByRole("button", { name: "Compare (1)" }) as HTMLButtonElement).disabled).toBe(true);
  });
});
