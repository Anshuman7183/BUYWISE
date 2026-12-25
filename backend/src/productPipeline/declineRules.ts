import type { ParsedRequirements } from "@buywise/contracts";

// Below these amounts, listings are almost always parts or accessories, not the product itself.
// These are deliberately generous rules of thumb, not market prices.
const FLOORS: Array<[RegExp, number]> = [
  [/\b(laptop|notebook)$/, 8000],
  [/\bsmartphone$/, 3000],
  [/\b(air conditioner|ac)$/, 15000],
  [/\b(refrigerator|fridge)$/, 5000],
  [/\b(television|tv)$/, 4000],
  [/\bwashing machine$/, 3000],
  [/\bmixer grinder$/, 700]
];

export function tooLowBudgetWarning({ productTerms, budget, typicalMinimumPrice }: ParsedRequirements): string | null {
  const term = productTerms?.[0];
  if (!term || budget.max === null) return null;
  // Gemini's estimate covers any product. It is never shown, so no price is presented as fact.
  if (typicalMinimumPrice && budget.max < typicalMinimumPrice) return `₹${budget.max.toLocaleString("en-IN")} is too low for a ${term}, so nothing is recommended. Try a higher budget.`;
  const floor = FLOORS.find(([pattern]) => pattern.test(term));
  if (!floor || budget.max >= floor[1]) return null;
  return `₹${budget.max.toLocaleString("en-IN")} is too low for a ${term}, so nothing is recommended. Try a budget of at least ₹${floor[1].toLocaleString("en-IN")}.`;
}
