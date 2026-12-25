import { describe, expect, it } from "vitest";
import { needsConditionCheck } from "./conditionCheck";

describe("condition check flag", () => {
  it.each([
    ["Lenovo ThinkPad T460, Core i7 6th, 8GB", 40000], ["HP Intel Core i5-7200U 8GB", 40000], ["Dell Latitude i5-10th Gen", 40000],
    ["Lenovo Ideapad i5-1035G1", 40000], ["Notebook with DDR3 RAM", 40000], ["Lenovo Chromebook N21", 9564]
  ])("flags %s", (title, price) => expect(needsConditionCheck(title, price)).toBe(true));
  it.each([
    ["HP 15 Core i5-1235U 12th Gen 16GB DDR4", 45000], ["ASUS Vivobook i7-13620H", 70000], ["HP 15 N100 4GB 128GB", 30000],
    ["Lenovo ThinkPad X13 Gen 1", 40000], ["Acer Aspire Ryzen 5 7520U", 35000]
  ])("leaves %s alone", (title, price) => expect(needsConditionCheck(title, price)).toBe(false));
});
