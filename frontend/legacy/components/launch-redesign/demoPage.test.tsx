/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import { RecommendationResponseSchema } from "@buywise/contracts";
import { RequirementSummary } from "../search/RequirementSummary";
import { DemoNotice } from "./DemoNotice";
import { NotCovered } from "./NotCovered";
import { ProductCard } from "./ProductCard";

const response = RecommendationResponseSchema.parse(fixture);

describe("demo page", () => {
  afterEach(cleanup);
  it("says what is live and what is a sample", () => {
    render(<DemoNotice />);
    expect(screen.getByRole("note").textContent).toContain("Demo: Gemini reads your request live. The products are samples.");
    expect(screen.getByRole("link", { name: "GitHub" }).getAttribute("href")).toContain("github.com/Anshuman7183/BUYWISE");
  });
  it.each([["gemini", "Google Gemini"], ["rules", "Backup rules"]] as const)("shows that %s read the request", (reader, label) => {
    render(<RequirementSummary requirements={{ ...response.requirements, productTerms: ["kettle"] }} reader={reader} />);
    expect(screen.getByText("How I read your request")).toBeTruthy();
    expect(screen.getByText("kettle")).toBeTruthy();
    expect(screen.getByText(label)).toBeTruthy();
  });
  it("keeps the budget and guessed uses out of must-haves", () => {
    render(<RequirementSummary requirements={{ ...response.requirements, constraints: ["for mother", "under 5000 INR"], priorities: [], intendedUses: ["kitchen cooking"] }} />);
    expect(screen.getByText("for mother")).toBeTruthy();
    expect(screen.queryByText(/under 5000|kitchen cooking/)).toBeNull();
  });
  it("labels a sample card and gives it no buy link", () => {
    render(<ProductCard product={{ ...response.products[0]!, source: "mock" }} selected={false} compareDisabled={false} onCompare={() => {}} />);
    expect(screen.getByText("Demo data")).toBeTruthy();
    expect(screen.queryByRole("link")).toBeNull();
    expect(screen.queryByText(/Price checked|Rating unavailable/)).toBeNull();
  });
  it("offers covered examples as buttons", () => {
    const onSelect = vi.fn();
    render(<NotCovered examples={["electric kettle under 1000"]} onSelect={onSelect} />);
    fireEvent.click(screen.getByRole("button", { name: "electric kettle under 1000" }));
    expect(onSelect).toHaveBeenCalledWith("electric kettle under 1000");
  });
});
