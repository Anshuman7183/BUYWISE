import { describe, expect, it } from "vitest";
import type { Product } from "@buywise/contracts";
import { toggleComparisonSelection } from "./selection";

const product = (id: string): Product => ({
  id,
  canonicalKey: id,
  title: id,
  brand: null,
  model: null,
  category: "laptop",
  source: "sample",
  merchant: "sample",
  seller: null,
  price: null,
  originalPrice: null,
  currency: "INR",
  rating: null,
  reviewCount: null,
  availability: null,
  imageUrl: null,
  productUrl: "https://example.com/" + id,
  specifications: {},
  fetchedAt: "2026-08-02T00:00:00Z",
  dataCompleteness: 0
});

describe("comparison selection", () => {
  it("adds, removes, and enforces the four-product limit", () => {
    const first = product("one");
    let selected = toggleComparisonSelection([], first);
    expect(selected).toHaveLength(1);
    selected = toggleComparisonSelection(selected, first);
    expect(selected).toHaveLength(0);

    selected = ["a", "b", "c", "d"].map(product);
    expect(toggleComparisonSelection(selected, product("e"))).toHaveLength(4);
  });
});
