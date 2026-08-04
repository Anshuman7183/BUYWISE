/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { APPEARANCE_STORAGE_KEY } from "../../hooks/useAppearance";
import { Header } from "./Header";
import { ThemeSelector } from "./ThemeSelector";

let prefersDark = false;
let changeListener: (() => void) | null = null;

beforeEach(() => {
  localStorage.clear();
  prefersDark = false;
  changeListener = null;
  vi.stubGlobal("matchMedia", vi.fn(() => ({
    get matches() { return prefersDark; },
    media: "(prefers-color-scheme: dark)",
    onchange: null,
    addEventListener: (_type: string, listener: () => void) => { changeListener = listener; },
    removeEventListener: (_type: string, listener: () => void) => { if (changeListener === listener) changeListener = null; },
    addListener: vi.fn(), removeListener: vi.fn(), dispatchEvent: vi.fn()
  })));
});

afterEach(() => { cleanup(); vi.unstubAllGlobals(); delete document.documentElement.dataset.theme; delete document.documentElement.dataset.appearance; });

describe("appearance selection", () => {
  it("defaults to system and follows operating-system changes", () => {
    render(<ThemeSelector />);
    const system = screen.getByRole("button", { name: "System appearance" });
    expect(system.getAttribute("aria-pressed")).toBe("true");
    expect(system.className).toContain("glass-control");
    expect(document.documentElement.dataset.theme).toBe("light");
    prefersDark = true;
    changeListener?.();
    expect(document.documentElement.dataset.theme).toBe("dark");
  });

  it("selects and restores explicit light and dark preferences", () => {
    const { unmount } = render(<ThemeSelector />);
    fireEvent.click(screen.getByRole("button", { name: "Dark appearance" }));
    expect(localStorage.getItem(APPEARANCE_STORAGE_KEY)).toBe("dark");
    expect(document.documentElement.dataset.theme).toBe("dark");
    fireEvent.click(screen.getByRole("button", { name: "Light appearance" }));
    expect(document.documentElement.dataset.theme).toBe("light");
    unmount();
    localStorage.setItem(APPEARANCE_STORAGE_KEY, "dark");
    render(<ThemeSelector />);
    expect(screen.getByRole("button", { name: "Dark appearance" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("keeps navigation and the appearance control labelled", () => {
    render(<Header dataMode="mock" />);
    expect(screen.getByRole("banner", { name: "BUYWISE navigation" })).toBeTruthy();
    expect(screen.getByRole("group", { name: "Appearance" })).toBeTruthy();
  });
});
