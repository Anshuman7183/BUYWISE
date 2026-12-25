import type { RankedProductRecord } from "../productRanking";
import type { ParsedRequirements } from "@buywise/contracts";
import type { RecommendationExplanationContext } from "./types";

const clean = (value: string, max: number) => value.trim().replace(/\s+/g, " ").slice(0, max);
export function buildExplanationContext(query: string, requirements: ParsedRequirements, records: RankedProductRecord[]): RecommendationExplanationContext {
  return { query: clean(query, 300), requirements, products: records.slice(0, records[0]?.product.source === "mock" ? 20 : 5).map((record, index) => ({
    productId: record.product.id, title: clean(record.product.title, 220), merchant: clean(record.product.merchant, 120), price: record.product.price, originalPrice: record.product.originalPrice, rating: record.product.rating, reviewCount: record.product.reviewCount, category: record.product.category ? clean(record.product.category, 80) : null, availability: record.product.availability ? clean(record.product.availability, 120) : null, specifications: Object.fromEntries(Object.entries(record.product.specifications).slice(0, 12).map(([key, value]) => [clean(key, 80), clean(value, 160)])), position: record.ranking.position || index + 1, matchedSignals: record.ranking.matchedSignals.slice(0, 8).map((signal) => clean(signal, 140)), missingSignals: record.ranking.missingSignals.slice(0, 8).map((signal) => clean(signal, 140))
  })) };
}
