import { describe, expect, it } from "vitest";
import { MockLLMProvider } from "../llm/providers/mockProvider";
import { tooLowBudgetWarning } from "./declineRules";

const parse = (query: string) => new MockLLMProvider().parseRequirements(query);

describe("declining instead of guessing", () => {
  it.each(["hello", "tell me a joke", "I am bored", "suggest a gift", "find me a plumber", "recharge my mobile", "help me with my homework", "apply for a loan"])("finds no product in %s", async (query) => {
    expect((await parse(query)).productTerms).toEqual([]);
  });
  it.each(["book shelf under 3000", "gift box under 800", "mixer grinder under 3000"])("still finds a product in %s", async (query) => {
    expect((await parse(query)).productTerms).not.toEqual([]);
  });
  it.each(["laptop under 500", "gaming laptop under 3000", "new smartphone under 300", "mixer grinder under 100", "split AC under 1000", "split air conditioner under 1000"])("says the budget is too low for %s", async (query) => {
    expect(tooLowBudgetWarning(await parse(query))).toContain("too low");
  });
  it.each(["laptop under 40000", "laptop bag under 1500", "mobile cover under 500", "mixer grinder under 3000"])("accepts %s", async (query) => {
    expect(tooLowBudgetWarning(await parse(query))).toBeNull();
  });
});
