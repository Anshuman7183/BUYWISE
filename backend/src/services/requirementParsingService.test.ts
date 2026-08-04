import { describe, expect, it } from "vitest";
import type { LLMProvider } from "../llm/types";
import { RequirementParsingService } from "./requirementParsingService";

const valid = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: [], constraints: [] };
const provider = (name: "gemini" | "ollama" | "mock", result: unknown): LLMProvider => ({ name, parseRequirements: async () => result as never });

describe("RequirementParsingService", () => {
  it("returns validated primary-provider requirements", async () => {
    const result = await new RequirementParsingService(provider("gemini", valid)).parse("laptop");
    expect(result.requirements).toEqual(valid);
    expect(result.usedFallback).toBe(false);
  });
  it("falls back to mock parsing when the primary fails", async () => {
    const result = await new RequirementParsingService({ name: "gemini", parseRequirements: async () => { throw new Error("unavailable"); } }, provider("mock", valid)).parse("laptop");
    expect(result.requirements).toEqual(valid);
    expect(result.usedFallback).toBe(true);
  });
  it("returns conservative requirements when both providers fail", async () => {
    const failing = { name: "mock" as const, parseRequirements: async () => { throw new Error("bad"); } };
    const result = await new RequirementParsingService(failing, failing).parse("laptop");
    expect(result.requirements).toEqual({ category: null, budget: { min: null, max: null, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] });
    expect(result.usedFallback).toBe(true);
  });
});
