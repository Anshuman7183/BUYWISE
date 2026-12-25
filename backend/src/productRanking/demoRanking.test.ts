import { describe, expect, it } from "vitest";
import { MockProductSource } from "../productSources/sources/mockProductSource";
import { ProductSourceOrchestrator } from "../productSources";
import { ProductPipelineService } from "../productPipeline/productPipelineService";
import { MockExplanationProvider } from "../recommendationExplanations/providers/mockExplanationProvider";
import { buildExplanationContext } from "../recommendationExplanations/buildExplanationContext";

const pipeline = new ProductPipelineService({ orchestrator: new ProductSourceOrchestrator([new MockProductSource()]) });

async function ask(query: string, term: string, max: number | null, priorities: string[] = [], constraints: string[] = []) {
  const requirements = { category: term, productTerms: [term], budget: { min: null, max, currency: "INR" as const }, intendedUses: [], priorities, constraints };
  const result = await pipeline.process({ query, requirements });
  return { ...result, requirements, top: result.records[0]!.product, specs: result.records.map((record) => record.product.specifications) };
}

describe("ranking follows what was asked", () => {
  it("puts the 108 MP phone first for camera", async () => {
    expect((await ask("phone under 20000 with a good camera", "phone", 20000, ["camera"])).top.specifications.Camera).toBe("108 MP");
  });
  it("puts a 6000 mAh phone first for battery", async () => {
    expect((await ask("phone under 20000 with long battery", "phone", 20000, ["battery"])).top.specifications.Battery).toBe("6000 mAh");
  });
  it.each([
    ["laptop", "a light laptop to carry", 100000, ["portability"], "Weight", "1.0 kg"],
    ["phone", "phone with a good camera", 20000, ["camera"], "Camera", "108 MP"],
    ["wireless earbuds", "earbuds with long battery", 3000, ["battery"], "Battery life", "35 hours"],
    ["monitor", "monitor for gaming", 20000, ["gaming"], "Refresh rate", "165 Hz"],
    ["keyboard", "keyboard for gaming", 4000, ["gaming"], "Type", "Mechanical"],
    ["mixer grinder", "powerful mixer grinder", 5000, ["power"], "Power", "1000 W"],
    ["kettle", "kettle for a big family", 1500, ["family"], "Capacity", "1.8 L"],
    ["pressure cooker", "cooker for a big family", 5000, ["family"], "Capacity", "7 L"],
    ["washing machine", "washing machine for a big family", 20000, ["family"], "Capacity", "8 kg"],
    ["fridge", "fridge with low electricity bill", 30000, ["electricity saving"], "Energy rating", "4 star"],
    ["air conditioner", "AC with low running cost", 40000, ["running cost"], "Energy rating", "5 star"],
    ["running shoes", "lightweight running shoes", 3000, ["lightweight"], "Weight", "260 g"],
    ["backpack", "backpack for travel", 4000, ["travel"], "Capacity", "55 L"],
    ["watch", "water resistant watch", 5000, ["water resistance"], "Water resistance", "100 m"],
    ["office chair", "office chair with good back support", 8000, ["back support"], "Back support", "Lumbar and headrest"]
  ])("%s: %s", async (term, query, max, priorities, key, expected) => {
    const result = await ask(query as string, term as string, max as number, priorities as string[]);
    expect(result.top.specifications[key as string]).toBe(expected);
  });
  it("does not simply sort by price when nothing is stated", async () => {
    const prices = (await ask("phone under 20000", "phone", 20000)).records.map((record) => record.product.price!);
    expect(prices).not.toEqual([...prices].sort((a, b) => a - b));
  });
});

describe("hard requirements", () => {
  it("lists only 1.5 ton AC units, and the others separately with what is missing", async () => {
    const result = await ask("1.5 ton AC under 40000", "air conditioner", 40000);
    expect(result.specs.every((spec) => spec.Capacity === "1.5 ton")).toBe(true);
    expect(result.closeRecords!.length).toBeGreaterThan(0);
    expect(result.closeRecords![0]!.product.doesNotMatch).toMatch(/not 1\.5 ton/);
  });
  it("lists only front loaders", async () => {
    expect((await ask("front load washing machine under 40000", "washing machine", 40000)).specs.every((spec) => spec.Type!.startsWith("Front load"))).toBe(true);
  });
  it("lists only laptops with 16 GB RAM or more", async () => {
    expect((await ask("laptop with 16 GB RAM under 90000", "laptop", 90000)).specs.every((spec) => ["16 GB", "32 GB"].includes(spec.RAM!))).toBe(true);
  });
  it("says what it cannot check", async () => {
    const result = await ask("women's running shoes under 3000 in red", "running shoes", 3000, [], ["for women"]);
    expect(result.warnings.join(" ")).toMatch(/can't check: .*women.*red/i);
  });
  it("says real brands are not in the demo", async () => {
    expect((await ask("samsung phone under 20000", "phone", 20000)).warnings.join(" ")).toContain("The demo has no real brands, so these are samples.");
  });
});

describe("reasons", () => {
  it("compares the real spec and names a trade-off", async () => {
    const result = await ask("phone under 20000 with a good camera", "phone", 20000, ["camera"]);
    const explanation = await new MockExplanationProvider().generateExplanation(buildExplanationContext("phone", result.requirements, result.records));
    expect(explanation.products[0]!.strengths).toContain("108 MP camera, the highest in your budget");
    expect(explanation.products[0]!.tradeoffs).toContain("Costs ₹8,000 more than the cheapest option");
    expect(result.warnings.join(" ")).not.toContain("Detailed scoring is unavailable");
  });
});

describe("reasons stay honest", () => {
  it("never calls a value the highest when every option has it, and never leaves a reason empty", async () => {
    const result = await ask("1.5 ton AC under 40000", "air conditioner", 40000);
    expect(result.records.flatMap((record) => record.ranking.matchedSignals).join(" ")).not.toMatch(/1\.5 ton capacity, the highest/);
    const shoes = await ask("running shoes under 3000", "running shoes", 3000);
    expect(shoes.records.every((record) => record.ranking.matchedSignals.length > 0)).toBe(true);
  });
});

describe("laptop battery", () => {
  it.each([["laptop under 100000 with long battery life", ["battery"]], ["laptop under 100000 for college and travel", []]])("%s", async (query, priorities) => {
    const { top } = await ask(query as string, "laptop", 100000, priorities as string[]);
    expect(top.specifications["Battery life"]).toBe("15 hours");
  });
});

describe("priorities the data cannot check", () => {
  it.each([["fridge", "quiet fridge", ["quiet"]], ["kettle", "kettle with good battery", ["battery"]]])("%s: says so", async (term, query, priorities) => {
    const { warnings } = await ask(query as string, term as string, null, priorities as string[]);
    expect(warnings.join(" ")).toContain(`The sample data can't check: ${(priorities as string[])[0]}.`);
  });
  it("stays quiet when it can", async () => {
    expect((await ask("phone with a good camera", "phone", 20000, ["camera", "value"])).warnings.join(" ")).not.toContain("can't check");
  });
});

describe("best value", () => {
  it("offers a cheaper choice when the top pick costs over twice the cheapest", async () => {
    const { records } = await ask("laptop under 70000 for coding", "laptop", 70000);
    const best = records.filter((record) => record.product.bestValue);
    expect(best).toHaveLength(1);
    expect(best[0]!.product.price!).toBeLessThan(records[0]!.product.price!);
    expect(best[0]!.product.bestValue).toMatch(/^₹14,000 less than the top pick, with 16 GB RAM/);
  });
  it("is left out when the top pick is not that much dearer", async () => {
    const { records } = await ask("1.5 ton AC under 40000", "air conditioner", 40000);
    expect(records.some((record) => record.product.bestValue)).toBe(false);
  });
});
