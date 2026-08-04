/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import type { Product } from "@buywise/contracts";
import { ProductCard } from "./ProductCard";

const product: Product = {
  id: "nullable-product",
  canonicalKey: "nullable-product",
  title: "Product with missing facts",
  brand: null,
  model: null,
  category: "laptop",
  source: "sample",
  merchant: "Sample merchant",
  seller: null,
  price: null,
  originalPrice: null,
  currency: "INR",
  rating: null,
  reviewCount: null,
  availability: null,
  imageUrl: null,
  productUrl: "https://example.com/nullable-product",
  specifications: {},
  fetchedAt: "2026-08-02T00:00:00Z",
  dataCompleteness: 0
};

describe("ProductCard", () => {
  afterEach(cleanup);
  it("renders explicit nullable-value fallbacks", () => {
    render(<ProductCard product={product} selected={false} compareDisabled={false} onCompare={() => undefined} />);
    expect(screen.getByText("Price unavailable")).toBeTruthy();
    expect(screen.getByText("Rating unavailable")).toBeTruthy();
  });

  it("exposes an accessible, non-colour-only wishlist state", () => {
    localStorage.clear();
    render(<ProductCard product={product} selected={false} compareDisabled={false} onCompare={() => undefined} />);
    const add = screen.getByRole("button", { name: "Add Product with missing facts to wishlist" });
    expect(add.getAttribute("aria-pressed")).toBe("false");
    expect(add.className).toContain("glass-control");
    fireEvent.click(add);
    expect(screen.getByRole("button", { name: "Remove Product with missing facts from wishlist" }).getAttribute("aria-pressed")).toBe("true");
  });
});
