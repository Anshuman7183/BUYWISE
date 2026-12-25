/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HeroDecisionPreview } from "./HeroDecisionPreview";
import { CategoryLaunchers, laptopExampleQuery } from "./CategoryLaunchers";
import { CapabilityShowcase } from "./CapabilityShowcase";
import App from "../../app/App";
import { AppProviders } from "../../app/providers";

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("homepage decision preview", () => {
  it("labels the preview as an example and keeps actions isolated", () => {
    render(<HeroDecisionPreview />);
    expect(screen.getByRole("region", { name: "Example BUYWISE decision preview" })).toBeTruthy();
    expect(screen.getAllByRole("article")).toHaveLength(3);
    expect(screen.getByRole("button", { name: /Save Zentro Game 16/i }).getAttribute("aria-pressed")).toBe("false");
    expect(screen.getByRole("button", { name: /Select Zentro Game 16.*example comparison/i }).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(screen.getByRole("button", { name: /Save Zentro Game 16/i }));
    expect(screen.getByRole("button", { name: /Remove Zentro Game 16/i }).getAttribute("aria-pressed")).toBe("true");
  });

  it("switches preview modes with selected semantics", () => {
    render(<HeroDecisionPreview />);
    const tradeoffs = screen.getByRole("button", { name: "Trade-offs" });
    fireEvent.click(tradeoffs);
    expect(tradeoffs.getAttribute("aria-pressed")).toBe("true");
    expect(screen.getAllByText("Price position:")).toHaveLength(3);
  });

  it("keeps guidance preview citations native and renders capabilities", () => {
    render(<CapabilityShowcase />);
    expect(screen.getByRole("heading", { name: "From shortlist to confident choice" })).toBeTruthy();
    expect(screen.getByText("Capacity and workload fit — Laptop memory guidance")).toBeTruthy();
    expect(screen.getByText("Capacity and workload fit — Laptop memory guidance").tagName).toBe("SUMMARY");
  });
});

describe("homepage category launchers", () => {
  it("offers only the supported laptop launcher and does not submit", () => {
    const onSelect = vi.fn();
    render(<CategoryLaunchers onSelect={onSelect} />);
    expect(screen.getByRole("button", { name: /Laptops Coding, college/i })).toBeTruthy();
    expect(screen.queryByText("Headphones")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Laptops Coding, college/i }));
    expect(onSelect).toHaveBeenCalledWith(laptopExampleQuery);
  });
});

describe("homepage flow order", () => {
  it("keeps trust indicators before the journey panel and decision section", () => {
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
    render(<AppProviders><App /></AppProviders>);
    const trust = screen.getByText("Natural-language search");
    const journey = screen.getByText("See the journey");
    const decision = screen.getByRole("heading", { name: "From shortlist to confident choice" });
    expect(Boolean(trust.compareDocumentPosition(journey) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
    expect(Boolean(journey.compareDocumentPosition(decision) & Node.DOCUMENT_POSITION_FOLLOWING)).toBe(true);
  });
});
