/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SearchForm } from "./SearchForm";

describe("SearchForm", () => {
  afterEach(cleanup);
  it("submits a valid natural-language query", async () => {
    const onSubmit = vi.fn();
    render(<SearchForm onSubmit={onSubmit} isLoading={false} />);
    const input = screen.getByLabelText("What are you shopping for?");

    fireEvent.change(input, { target: { value: "Best laptop for coding" } });
    fireEvent.submit(input.closest("form")!);

    await waitFor(() => expect(onSubmit).toHaveBeenCalledWith("Best laptop for coding"));
  });

  it("shows a validation error for an empty query", async () => {
    const onSubmit = vi.fn();
    render(<SearchForm onSubmit={onSubmit} isLoading={false} />);
    fireEvent.click(screen.getByRole("button", { name: "Find my options" }));

    await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
