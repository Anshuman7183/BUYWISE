/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import App from "./App";
import { AppProviders } from "./providers";

// No server: the page runs on the shared samples, whatever is in frontend/.env.
vi.mock("../config/runtime", () => ({ sampleProducts: true, frontendRuntime: { dataMode: "mock", backendUrl: "http://127.0.0.1:1" } }));

describe("the page", () => {
  beforeEach(() => {
    window.history.replaceState(null, "");
    localStorage.clear();
    vi.stubGlobal("matchMedia", vi.fn(() => ({ matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn(), addListener: vi.fn(), removeListener: vi.fn() })));
    vi.stubGlobal("scrollTo", vi.fn());
  });
  afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

  it("replaces the home page with focused results, and goes home again", async () => {
    render(<AppProviders><App /></AppProviders>);
    expect(screen.getByRole("heading", { name: "How it works" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "laptop under 70000 for coding" }));
    expect(await screen.findByRole("heading", { name: /sample options fit/ })).toBeTruthy();
    expect(screen.queryByRole("heading", { name: "How it works" })).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole("region", { name: "Search results" }));
    fireEvent.click(screen.getByRole("button", { name: "BUYWISE home" }));
    expect(screen.getByRole("heading", { name: "How it works" })).toBeTruthy();
  });

  it("has one light and dark button that remembers the choice", () => {
    render(<AppProviders><App /></AppProviders>);
    fireEvent.click(screen.getByRole("button", { name: "Switch to dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("buywise-appearance")).toBe("dark");
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeTruthy();
  });
});
