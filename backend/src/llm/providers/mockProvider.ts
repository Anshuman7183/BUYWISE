import { ParsedRequirementsSchema, type ParsedRequirements } from "@buywise/contracts";
import type { LLMProvider } from "../types";

const categories: Array<[RegExp, string]> = [[/\b(laptop|notebook)\b/i, "laptop"], [/\b(smartphone|smart phone|mobile|phone)\b/i, "smartphone"], [/\b(headphones?|earbuds?)\b/i, "headphones"], [/\b(monitors?|display)\b/i, "monitor"], [/\b(keyboards?)\b/i, "keyboard"]];
const uses = ["coding", "gaming", "college", "editing", "travel", "office work"];
const priorities = ["battery", "performance", "camera", "portability", "display", "comfort", "value"];
function amount(value: string): number { const v = value.replace(/,/g, "").toLowerCase(); return Math.round(Number.parseFloat(v.endsWith("k") ? v.slice(0, -1) + "000" : v)); }

export class MockLLMProvider implements LLMProvider {
  readonly name = "mock" as const;
  async parseRequirements(query: string): Promise<ParsedRequirements> {
    const text = query.trim(); const lower = text.toLowerCase();
    const category = categories.find(([pattern]) => pattern.test(text))?.[1] ?? null;
    const range = text.match(/(?:between|from)\s*₹?\s*([\d,]+(?:\.\d+)?)\s*(?:and|to|-)\s*₹?\s*([\d,]+(?:\.\d+)?)/i);
    const upper = text.match(/(?:under|below|upto|up to|within)\s*₹?\s*([\d,]+(?:\.\d+)?k?)/i);
    const budget = { min: range?.[1] ? amount(range[1]) : null, max: range?.[2] ? amount(range[2]) : upper?.[1] ? amount(upper[1]) : null, currency: "INR" as const };
    const intendedUses = uses.filter((value) => lower.includes(value));
    const foundPriorities = priorities.filter((value) => lower.includes(value));
    const constraints = [lower.includes("lightweight") || lower.includes("light weight") ? "lightweight" : null, lower.includes("long battery life") || lower.includes("all-day battery") ? "long battery life" : null, lower.includes("wireless") ? "wireless" : null].filter((value): value is string => value !== null);
    return ParsedRequirementsSchema.parse({ category, budget, intendedUses, priorities: foundPriorities, constraints });
  }
}
