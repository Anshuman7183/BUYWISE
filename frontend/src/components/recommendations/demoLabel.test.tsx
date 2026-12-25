/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import { RecommendationResponseSchema } from "@buywise/contracts";
import { ProductCard } from "./ProductCard";

const product = RecommendationResponseSchema.parse(fixture).products[0]!;

describe("product card labels", () => {
  afterEach(cleanup);
  it("gives a sample no buy link, rating or price-check time", () => {
    render(<ProductCard product={{ ...product, source: "mock" }} selected={false} compareDisabled={false} onCompare={() => {}} />);
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText(/Price checked|Rating|reviews|Sold by/)).toBeNull();
  });
  it("does not mark live products, and calls an earlier price the seller's", () => {
    render(<ProductCard product={{ ...product, source: "shopify_catalog", price: 100, originalPrice: 150 }} selected={false} compareDisabled={false} onCompare={() => {}} />);
    expect(screen.getByRole("link", { name: /View deal/ })).toBeTruthy();
    expect(screen.getByText(/Seller's listed earlier price/)).toBeTruthy();
  });
});
