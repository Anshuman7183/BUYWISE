import type { ComparisonResponse, ParsedRequirements, RecommendationExplanation } from "@buywise/contracts";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";

export type AdvisorHistoryMessage = { role: "user" | "assistant"; content: string };
export type AdvisorProductContext = { productId: string; title: string; merchant: string; price: number | null; originalPrice: number | null; rating: number | null; reviewCount: number | null; category: string | null; availability: string | null; specifications: Record<string, string>; matchedSignals: string[]; missingSignals: string[] };
export type ConversationalAdvisorContext = { originalQuery: string; requirements: ParsedRequirements; products: AdvisorProductContext[]; selectedProductIds: string[]; recommendationExplanation: RecommendationExplanation | null; comparison: ComparisonResponse | null; history: AdvisorHistoryMessage[]; knowledgeEvidence?: AdvisorKnowledgeEvidence[] };
export type ConversationalAdvisorReply = { answer: string; referencedProductIds: string[]; referencedKnowledgeIds?: string[]; nextAction: "none" | "new_search" | "compare_selected"; suggestedQuery: string | null };
export interface ConversationalAdvisorProvider { readonly name: string; generateReply(context: ConversationalAdvisorContext, userMessage: string, options?: { signal?: AbortSignal }): Promise<ConversationalAdvisorReply>; }
export type ConversationalAdvisorServiceResult = { reply: ConversationalAdvisorReply | null; provider: string; fallbackUsed: boolean; warning: string | null; durationMs: number };
