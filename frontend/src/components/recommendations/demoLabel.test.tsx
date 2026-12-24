/** @vitest-environment jsdom */
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import { RecommendationResponseSchema } from "@buywise/contracts";
import { ProductCard } from "./ProductCard";

const product = RecommendationResponseSchema.parse(fixture).products[0]!;

describe("product card labels", () => {
  afterEach(cleanup);
  it("marks mock products as demo data", () => {
    render(<ProductCard product={{ ...product, source: "mock" }} selected={false} compareDisabled={false} onCompare={() => {}} />);
    expect(screen.getByText("Demo data")).toBeTruthy();
  });
  it("does not mark live products, and calls an earlier price the seller's", () => {
    render(<ProductCard product={{ ...product, source: "shopify_catalog", price: 100, originalPrice: 150 }} selected={false} compareDisabled={false} onCompare={() => {}} />);
    expect(screen.queryByText("Demo data")).toBeNull();
    expect(screen.getByText(/Seller's listed earlier price/)).toBeTruthy();
  });
});
