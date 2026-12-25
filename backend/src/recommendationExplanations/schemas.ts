import { z } from "zod";
import type { RecommendationExplanation, RecommendationExplanationContext } from "./types";

const item = z.object({ productId: z.string().trim().min(1).max(160), summary: z.string().trim().min(1).max(500), strengths: z.array(z.string().trim().min(1).max(180)).max(3), tradeoffs: z.array(z.string().trim().min(1).max(180)).max(3) }).strict();
export const RecommendationExplanationSchema = z.object({ overview: z.string().trim().min(1).max(700), products: z.array(item).max(20) }).strict();

export function validateGroundedExplanation(value: unknown, context: RecommendationExplanationContext): RecommendationExplanation {
  const parsed = RecommendationExplanationSchema.parse(value);
  const allowed = new Set(context.products.map((product) => product.productId));
  const seen = new Set<string>();
  const byId = new Map(parsed.products.map((product) => [product.productId, product]));
  for (const product of parsed.products) {
    if (!allowed.has(product.productId) || seen.has(product.productId)) throw new Error("Explanation contains an invalid or duplicate product.");
    seen.add(product.productId);
    const strengths = [...new Set(product.strengths)];
    const tradeoffs = [...new Set(product.tradeoffs)].filter((tradeoff) => !strengths.includes(tradeoff));
    byId.set(product.productId, { ...product, strengths, tradeoffs });
  }
  if (context.products.length > 0 && parsed.products.length === 0) throw new Error("Explanation omitted all supplied products.");
  return { overview: parsed.overview, products: context.products.filter((product) => byId.has(product.productId)).map((product) => byId.get(product.productId)!) };
}
