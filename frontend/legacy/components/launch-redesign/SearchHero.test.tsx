/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchHero } from "./SearchHero";

afterEach(cleanup);

describe("SearchHero category launcher", () => {
  it("prefills the main search field without submitting", () => {
    const onSubmit = vi.fn();
    render(<SearchHero onSubmit={onSubmit} isLoading={false} />);
    fireEvent.click(screen.getByRole("button", { name: /Laptops Coding, college/i }));
    expect((screen.getByRole("textbox", { name: "What are you shopping for?" }) as HTMLInputElement).value).toBe("Best laptop under ₹70,000 for coding and college");
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
