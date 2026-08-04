/** @vitest-environment jsdom */
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import type { RecommendationResponse } from "@buywise/contracts";
import { EmptyResults } from "./EmptyResults";
import { ResultsHeader } from "./ResultsHeader";
import { ResultsWarning } from "./ResultsWarning";

const response: RecommendationResponse = {
  requestId: "test",
  query: "sample laptop",
  requirements: {
    category: "laptop",
    budget: { min: null, max: 70000, currency: "INR" },
    intendedUses: ["coding"],
    priorities: [],
    constraints: []
  },
  products: [],
  summary: null,
  explanation: null,
  warnings: [],
  sources: [],
  generatedAt: "2026-08-02T00:00:00Z"
};

describe("recommendation result states", () => {
  it("renders a successful result heading", () => {
    render(<ResultsHeader response={{ ...response, products: [{
      id: "one", canonicalKey: "one", title: "Sample laptop", brand: null, model: null, category: "laptop", source: "sample", merchant: "sample", seller: null, price: 1, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: "https://example.com/one", specifications: {}, fetchedAt: "2026-08-02T00:00:00Z", dataCompleteness: 0.1
    }] }} />);
    expect(screen.getByText("Good options to start with")).toBeTruthy();
    expect(screen.getByText(/1 product/)).toBeTruthy();
  });

  it("renders warnings and the no-results state", () => {
    render(<><ResultsWarning warnings={["One source was unavailable."]} /><EmptyResults /></>);
    expect(screen.getByText("One source was unavailable.")).toBeTruthy();
    expect(screen.getByText("Nothing to show yet")).toBeTruthy();
  });
});
