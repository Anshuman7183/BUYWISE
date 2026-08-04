import { describe, expect, it } from "vitest";
import { formatProductPrice } from "./productDisplay";

describe("canonical product display values", () => {
  it("does not render a fabricated price", () => {
    expect(formatProductPrice(null)).toBe("Price unavailable");
    expect(formatProductPrice(67990)).toContain("67,990");
  });
});
