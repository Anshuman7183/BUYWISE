/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import type { ComparisonResponse, Product } from "@buywise/contracts";
import { ComparisonResults } from "./ComparisonResults";

const response: ComparisonResponse = {
  comparisonId: "comparison",
  products: fixture.products.slice(0, 2) as Product[],
  criteria: [{ key: "price", label: "Price", values: [{ productId: fixture.products[0].id, displayValue: "₹50,000", numericValue: 50000, status: "best" }, { productId: fixture.products[1].id, displayValue: null, numericValue: null, status: "unknown" }], bestProductIds: [fixture.products[0].id] }],
  recommendation: { productId: fixture.products[0].id, summary: "A grounded fit.", reasons: ["Within budget"], tradeoffs: ["Battery information unavailable"] },
  warnings: ["One source was partial."],
  generatedAt: "2026-08-02T00:00:00Z"
};

describe("ComparisonResults", () => {
  it("renders order, unknown values, best markers, recommendation, and warnings", () => {
    render(<ComparisonResults response={response} />);
    expect(screen.getByRole("heading", { name: "Comparison" })).toBeTruthy();
    expect(screen.getByText("Best among selected")).toBeTruthy();
    expect(screen.getByText("Unavailable")).toBeTruthy();
    expect(screen.getByText("A grounded fit.")).toBeTruthy();
    expect(screen.getByText("One source was partial.")).toBeTruthy();
    expect(screen.queryByText(/score|breakdown/i)).toBeNull();
  });

  it("omits the recommendation block when no product is recommended", () => {
    const { container, rerender } = render(<ComparisonResults response={response} />);
    rerender(<ComparisonResults response={{ ...response, recommendation: { productId: null, summary: null, reasons: [], tradeoffs: [] } }} />);
    expect(container.querySelector("#comparison-recommendation-heading")).toBeNull();
  });
});
