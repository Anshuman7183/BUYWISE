import { ADVISOR_MAX_PRODUCTS } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import type { ComparisonResponse, ParsedRequirements, RecommendationExplanation } from "@buywise/contracts";
import type { AdvisorHistoryMessage, AdvisorProductContext, ConversationalAdvisorContext } from "./types";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";

const trim = (value: string, max: number) => value.trim().replace(/\s+/g, " ").slice(0, max);
const signals = (values: string[]) => values.map((value) => trim(value, 100)).filter(Boolean).slice(0, 6);

export function buildAdvisorContext(input: { originalQuery: string; requirements: ParsedRequirements; rankedRecords: RankedProductRecord[]; selectedProductIds?: string[]; recommendationExplanation?: RecommendationExplanation | null; comparison?: ComparisonResponse | null; history?: AdvisorHistoryMessage[]; knowledgeEvidence?: AdvisorKnowledgeEvidence[] }): ConversationalAdvisorContext {
  const products: AdvisorProductContext[] = input.rankedRecords.slice(0, ADVISOR_MAX_PRODUCTS).map((record) => ({ productId: record.product.id, title: trim(record.product.title, 220), merchant: trim(record.product.merchant, 120), price: record.product.price, originalPrice: record.product.originalPrice, rating: record.product.rating, reviewCount: record.product.reviewCount, category: record.product.category ? trim(record.product.category, 80) : null, availability: record.product.availability ? trim(record.product.availability, 120) : null, specifications: Object.fromEntries(Object.entries(record.product.specifications).slice(0, 12).map(([key, value]) => [trim(key, 80), trim(value, 160)])), matchedSignals: signals(record.ranking.matchedSignals), missingSignals: signals(record.ranking.missingSignals) }));
  const allowed = new Set(products.map((product) => product.productId));
  const evidence: AdvisorKnowledgeEvidence[] = []; const seenEvidence = new Set<string>(); let remainingEvidence = 3200;
  for (const item of input.knowledgeEvidence ?? []) {
    if (evidence.length >= 4 || seenEvidence.has(item.citationId) || remainingEvidence <= 0) continue;
    const content = trim(item.content, Math.min(1000, remainingEvidence)); if (!content) continue;
    evidence.push({ ...item, content, source: { ...item.source } }); seenEvidence.add(item.citationId); remainingEvidence -= content.length;
  }
  return { originalQuery: trim(input.originalQuery, 300), requirements: input.requirements, products, selectedProductIds: [...new Set(input.selectedProductIds ?? [])].filter((id) => allowed.has(id)), recommendationExplanation: input.recommendationExplanation ?? null, comparison: input.comparison ?? null, history: (input.history ?? []).slice(-6).map((message) => ({ role: message.role, content: trim(message.content, 500) })), knowledgeEvidence: evidence };
}
