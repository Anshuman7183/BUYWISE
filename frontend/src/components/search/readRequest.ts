import type { ParsedRequirements } from "@buywise/contracts";

const money = (value: number) => `₹${value.toLocaleString("en-IN")}`;
const BUDGET_WORDS = /\b(under|below|above|within|upto|up to|max|maximum|min|minimum|budget|price|inr|rs)\b|₹/i;
const GENERAL_PRAISE = /^(the )?(best|good|top|nice)( quality)?$/i;

/** The first five letters of each longer word, so "gaming" matches "games". */
const stems = (text: string) => (text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).map((word) => word.slice(0, 5));
export const shareWord = (a: string, b: string) => stems(a).some((stem) => stems(b).includes(stem));

/** Hindi script, or common Hinglish words. Wishes are then translated, so they can't be matched by word. */
const HINDI = /[\u0900-\u097F]|\b(ke|ki|ka|ko|liye|chahiye|wala|wali|wale|andar|mein|hai|sasta|sasti|accha|achha|acchi|halka|halki)\b/i;

export type RequestReading = { product: string | null; budget: string | null; mustHaves: string[] };

/**
 * What the user said, in display form. The reader may add uses it guessed ("grinding spices"
 * for a mixer), so a use is shown only when one of its words is in the request.
 * The same goes for a priority, unless the request had to be translated.
 */
export function readRequest(query: string, requirements: ParsedRequirements): RequestReading {
  const { min, max } = requirements.budget;
  const budget = min !== null && max !== null ? `${money(min)} to ${money(max)}` : max !== null ? `Up to ${money(max)}` : min !== null ? `${money(min)} or more` : null;
  const product = requirements.productTerms?.[0] ?? requirements.category;
  // The product's own words don't count: "grinder" is not a request "for grinding".
  const productWords = stems([product ?? "", ...(requirements.productTerms ?? [])].join(" "));
  const saidWords = stems(query).filter((stem) => !productWords.includes(stem));
  const uses = requirements.intendedUses.filter((use) => stems(use).some((stem) => saidWords.includes(stem))).map((use) => `for ${use}`);
  const priorities = requirements.priorities.filter((priority) => HINDI.test(query) || shareWord(priority, query));
  const mustHaves: string[] = [];
  for (const value of [...requirements.constraints, ...priorities, ...uses]) {
    if (BUDGET_WORDS.test(value) || GENERAL_PRAISE.test(value) || value.toLowerCase() === product?.toLowerCase()) continue;
    // "light" and "lightweight", or "gaming" and "for gaming", are one wish.
    if (mustHaves.some((kept) => kept.toLowerCase() === value.toLowerCase() || shareWord(kept, value))) continue;
    mustHaves.push(value);
  }
  return { product, budget, mustHaves };
}
