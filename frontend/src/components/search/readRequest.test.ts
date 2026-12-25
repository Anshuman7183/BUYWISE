import { describe, expect, it } from "vitest";
import type { ParsedRequirements } from "@buywise/contracts";
import { readRequest } from "./readRequest";

const requirements = (extra: Partial<ParsedRequirements>): ParsedRequirements => ({ category: "laptop", productTerms: ["laptop"], budget: { min: null, max: null, currency: "INR" }, intendedUses: [], priorities: [], constraints: [], ...extra });

describe("the brief", () => {
  it("shows a use the user said, and leaves out uses the reader guessed", () => {
    const reading = readRequest("laptop under 70000 for coding", requirements({ budget: { min: null, max: 70000, currency: "INR" }, intendedUses: ["coding", "gaming", "office work"] }));
    expect(reading).toEqual({ product: "laptop", budget: "Up to ₹70,000", mustHaves: ["for coding"] });
  });
  it("says one wish once, and keeps budget words and praise out", () => {
    const reading = readRequest("best light gaming laptop under 70000", requirements({ constraints: ["light", "under 70000 INR", "gaming"], priorities: ["lightweight", "best"], intendedUses: ["gaming"] }));
    expect(reading.mustHaves).toEqual(["light", "gaming"]);
  });
  it("leaves out a priority the reader guessed, but keeps a translated one", () => {
    expect(readRequest("guitar for beginners", requirements({ productTerms: ["guitar"], constraints: ["for beginners"], priorities: ["easy to play"] })).mustHaves).toEqual(["for beginners"]);
    expect(readRequest("halka laptop chahiye", requirements({ priorities: ["lightweight"] })).mustHaves).toEqual(["lightweight"]);
  });
  it("keeps a requirement translated from Hinglish", () => {
    expect(readRequest("mummy ke liye mixer grinder", requirements({ productTerms: ["mixer grinder"], constraints: ["for mother"], intendedUses: ["kitchen grinding"] })).mustHaves).toEqual(["for mother"]);
  });
});
