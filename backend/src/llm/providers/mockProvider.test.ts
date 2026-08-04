import { describe, expect, it } from "vitest";
import { MockLLMProvider } from "./mockProvider";

describe("MockLLMProvider", () => {
  const provider = new MockLLMProvider();
  it("extracts category, maximum budget, uses, and priorities", async () => {
    const result = await provider.parseRequirements("Best laptop under ₹70000 for coding and gaming with long battery life and performance");
    expect(result).toMatchObject({ category: "laptop", budget: { min: null, max: 70000 }, intendedUses: ["coding", "gaming"], priorities: ["battery", "performance"] });
  });
  it("extracts a budget range deterministically", async () => {
    const result = await provider.parseRequirements("smartphone between ₹50000 and ₹80000 for travel, camera and value");
    expect(result.budget).toEqual({ min: 50000, max: 80000, currency: "INR" });
    expect(result.category).toBe("smartphone");
  });
});
