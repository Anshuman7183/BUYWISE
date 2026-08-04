import type { RecommendationExplanationContext } from "./types";
export function buildExplanationPrompt(context: RecommendationExplanationContext): string {
  return `Explain these ranked shopping options using only the supplied facts. Missing information is unknown. Do not invent specifications, discounts, warranties, delivery, availability, or claims that one product is objectively best. Return only JSON with overview and products (productId, summary, strengths, tradeoffs), with at most three strengths and tradeoffs per product.\n${JSON.stringify(context)}`;
}
