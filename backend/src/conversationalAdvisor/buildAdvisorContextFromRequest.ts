import type { AdvisorHistoryMessage, AdvisorRequest } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import { buildAdvisorContext } from "./buildAdvisorContext";
import type { ConversationalAdvisorContext } from "./types";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";

const emptyBreakdown = { relevance: 0, budgetFit: 0, useCaseFit: 0, priorityFit: 0, ratingQuality: 0, reviewConfidence: 0, specificationFit: 0, dataCompleteness: 0, valueScore: 0, penalties: 0, total: 0 };
export function buildAdvisorContextFromRequest(request: AdvisorRequest, options: { history?: AdvisorHistoryMessage[]; knowledgeEvidence?: AdvisorKnowledgeEvidence[] } = {}): ConversationalAdvisorContext {
  const records: RankedProductRecord[] = request.products.slice(0, 5).map((product, index) => ({ product, provenance: [], ranking: { position: index + 1, score: 0, breakdown: emptyBreakdown, matchedSignals: [], missingSignals: [] } }));
  return buildAdvisorContext({ originalQuery: request.originalQuery, requirements: request.requirements, rankedRecords: records, selectedProductIds: request.selectedProductIds, recommendationExplanation: request.recommendationExplanation, comparison: request.comparison, history: (options.history ?? request.history).slice(-6), ...(options.knowledgeEvidence ? { knowledgeEvidence: options.knowledgeEvidence } : {}) });
}
