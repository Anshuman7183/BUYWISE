import { describe, expect, it, vi } from "vitest";
import { ProductPipelineService } from "./productPipelineService";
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

describe("polite openers", () => {
  it.each([
    ["I am looking for a laptop under 50000", "laptop"],
    ["can you suggest a good phone under 20000", "phone"],
    ["help me find a mixer grinder under 3000", "mixer grinder"],
    ["tell me the best laptop for coding under 60000", "laptop"],
    ["hi, need a laptop under 50000", "laptop"],
    ["what is the best AC under 40000", "air conditioner"],
    ["hello, I am looking for a toaster under 2000", "toaster"],
    ["what laptop is good for coding", "laptop"]
  ])("do not cause a refusal: %s", async (query, term) => {
    expect((await parse(query)).productTerms).toEqual([term]);
  });
  it.each(["help me with my homework", "can you sing a song", "thanks a lot", "good morning", "I need a job"])("still declines %s", async (query) => {
    expect((await parse(query)).productTerms).toEqual([]);
  });
});

describe("questions and places are not products", () => {
  it.each(["what's the weather", "best restaurant near me"])("declines %s", async (query) => {
    expect((await parse(query)).productTerms).toEqual([]);
  });
});

describe("no product named", () => {
  it("recommends nothing and does not search", async () => {
    const search = vi.fn();
    const requirements = { category: null, productTerms: [], budget: { min: null, max: null, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };
    const result = await new ProductPipelineService({ orchestrator: { search } as never }).process({ query: "translate hello to french", requirements });
    expect(result.records).toEqual([]);
    expect(search).not.toHaveBeenCalled();
  });
});
