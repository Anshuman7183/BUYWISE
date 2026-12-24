import { ParsedRequirementsSchema, type ParsedRequirements } from "@buywise/contracts";
import type { LLMProvider } from "../types";

const categories: Array<[RegExp, string]> = [[/\b(laptop|notebook)\b/i, "laptop"], [/\b(smartphone|smart phone|mobile|phone)\b/i, "smartphone"], [/\b(headphones?|earbuds?)\b/i, "headphones"], [/\bmonitors?\b/i, "monitor"], [/\b(keyboards?)\b/i, "keyboard"]];
const uses = ["coding", "gaming", "college", "editing", "travel", "office work"];
const priorities = ["battery", "performance", "camera", "portability", "display", "comfort", "value"];
const accessoryAfter = /^\s+(bag|sleeve|stand|case|cover|charger|table|cooler|cooling|skin|holder|strap|mount|pouch)\b/i;
const filler = new Set("which what whats best good great top nice cheap budget new should shall can could would do does i we me my you a an the some any buy get want need looking find show suggest recommend please is are it of to in on and or something anything product products one option options".split(" "));
const minimumPhrase = /(?:above|over|at least|more than|minimum|min)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?k?)\b(?!\s*(?:gb|tb|hz|mah|w\b|inch|star|hour))/i;
const budgetPhrase = /(?:between|from)\s*(?:₹|rs\.?|inr)?\s*[\d,.]+k?\s*(?:and|to|-)\s*(?:₹|rs\.?|inr)?\s*[\d,.]+k?|(?:under|below|upto|up to|within|less than|around|above|over|at least|more than|minimum)\s*(?:₹|rs\.?|inr)?\s*[\d,.]+k?|₹\s*[\d,.]+k?/gi;

// Polite openers carry no meaning. They are removed before deciding what was asked.
const openers = [
  /^(hi|hello|hey|good (morning|afternoon|evening|night)|thanks( a lot| so much)?|thank you( so much| very much)?)( there)?\b[\s,!.-]*/,
  /^(please|kindly)\s+/,
  /^(i am|i'm|im) (looking|searching) for\s+/,
  /^(i )?(need|want)( to buy)?\s+/,
  /^looking for\s+/,
  /^(can|could) you (please )?(help me (to )?)?(suggest|recommend|find|show|get)( me)?\s+/,
  /^help me (to )?(find|choose|buy|pick|get)\s+/,
  /^(tell me|show me|what is|what are|what's|which is|which are)( the| a)? (?=(best|good|cheapest|top)\b)/
];
function withoutOpeners(query: string): string {
  let text = query.trim().toLowerCase();
  for (let before = ""; before !== text;) { before = text; for (const opener of openers) text = text.replace(opener, ""); }
  return text;
}

// What is left after the openers, when it is clearly not about buying a product.
const notShopping = [
  /^(i am|i'm|help me|can you|could you|tell me|is this|call)\b/,
  /\bnear me\b/,
  /^(book|order|cancel|track|renew|recharge|transfer|apply|pay) (a|an|my|for|money)\b/,
  /\b(find me a (plumber|electrician|carpenter|doctor|job)|need a job)\b/,
  /^(a )?job\b/,
  /^(suggest|recommend|give me)? ?(a |some )?gifts?( ideas?)?$/
];
const isShopping = (text: string, hasBudget: boolean): boolean => !notShopping.some((pattern) => pattern.test(text))
  // A question with no budget that doesn't ask what to buy is a general question.
  && (hasBudget || !/^(who|what|when|where|why|how)\b/.test(text) || /\bshould i (buy|get)\b|^what\b.*\b(best|good)\b/.test(text));

/** The words naming the product, or "" when the request names none. */
function productPhrase(query: string): string {
  const text = query.toLowerCase().replace(budgetPhrase, " ").split(/\bfor\b|\bwith\b|[?.!,]/)[0] ?? "";
  return text.split(/[^a-z0-9-]+/).filter((word) => word && !filler.has(word)).slice(0, 4).join(" ");
}

function amount(value: string): number { const v = value.replace(/,/g, "").toLowerCase(); return Math.round(Number.parseFloat(v) * (v.endsWith("k") ? 1000 : 1)); }

export class MockLLMProvider implements LLMProvider {
  readonly name = "mock" as const;
  async parseRequirements(query: string): Promise<ParsedRequirements> {
    const text = query.trim(); const lower = text.toLowerCase();
    const match = categories.map(([pattern, name]) => ({ name, found: pattern.exec(text) })).find((entry) => entry.found);
    const found = match?.found;
    // "laptop bag" is a bag, not a laptop.
    const category = found && !accessoryAfter.test(text.slice(found.index + found[0].length)) ? match.name : null;
    const request = withoutOpeners(text);
    const words = category ? found![0].toLowerCase() : productPhrase(request);
    const named = words === "ac" ? "air conditioner" : words;
    const phrase = isShopping(request, budgetPhrase.test(lower)) ? named : "";
    budgetPhrase.lastIndex = 0;
    const productTerms = phrase ? [phrase] : [];
    const range = text.match(/(?:between|from)\s*₹?\s*([\d,]+(?:\.\d+)?)\s*(?:and|to|-)\s*₹?\s*([\d,]+(?:\.\d+)?)/i);
    const upper = text.match(/(?:under|below|upto|up to|within|less than)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?k?)/i);
    const lowest = text.match(minimumPhrase)?.[1];
    const budget = { min: range?.[1] ? amount(range[1]) : lowest ? amount(lowest) : null, max: range?.[2] ? amount(range[2]) : upper?.[1] ? amount(upper[1]) : null, currency: "INR" as const };
    const intendedUses = uses.filter((value) => lower.includes(value));
    const foundPriorities = priorities.filter((value) => lower.includes(value));
    const constraints = [lower.includes("lightweight") || lower.includes("light weight") ? "lightweight" : null, lower.includes("long battery life") || lower.includes("all-day battery") ? "long battery life" : null, lower.includes("wireless") ? "wireless" : null].filter((value): value is string => value !== null);
    const audience = /\bfor (men|women)\b/.exec(lower)?.[0];
    if (audience) constraints.push(audience);
    const used = /\b(refurbished|renewed|pre-?owned|second[- ]?hand|used)\b/.exec(lower)?.[0];
    if (used) constraints.push(used);
    return ParsedRequirementsSchema.parse({ category, productTerms, budget, intendedUses, priorities: foundPriorities, constraints });
  }
}
