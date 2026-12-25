import { describe, expect, it } from "vitest";
import { MockLLMProvider } from "./mockProvider";

const budget = async (query: string) => { const { min, max } = (await new MockLLMProvider().parseRequirements(query)).budget; return [min, max]; };

describe("backup reader amounts", () => {
  it.each([
    ["laptop under 1 lakh", null, 100000],
    ["tv under 1.5 lakh", null, 150000],
    ["50000 tak ka laptop dikhao", null, 50000],
    ["phone 20k ke andar", null, 20000],
    ["20000 se kam wala phone", null, 20000],
    ["laptop between 40k and 60k", 40000, 60000],
    ["laptop between 40 and 60k", 40000, 60000],
    ["laptop between 1 and 1.5 lakh", 100000, 150000],
    ["laptop 50000", null, 50000],
    ["office chair, max 8000", null, 8000],
    ["mujhe 2000 ke andar ek kettle chahiye", null, 2000],
    ["mixer 3 hazar tak", null, 3000],
    ["phone not more than 15000", null, 15000],
    ["kettle 2k", null, 2000],
    ["laptop above 1 lakh", 100000, null]
  ])("%s", async (query, min, max) => {
    expect(await budget(query)).toEqual([min, max]);
  });
  it.each(["iphone 15", "rtx 4060 laptop", "4k tv", "power bank 20000 mah", "laptop with 16 gb ram", "55 inch tv", "diary 2026", "phone under 6 inch", "galaxy m34"])("finds no budget in %s", async (query) => {
    expect(await budget(query)).toEqual([null, null]);
  });
});
