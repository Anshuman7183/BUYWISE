import type { RunnableConfig } from "@langchain/core/runnables";
import { buildExplanationContext, RecommendationExplanationService, validateGroundedExplanation } from "../../recommendationExplanations";
import type { RecommendationExplanationServiceResult } from "../../recommendationExplanations";
import { createExplanationProvider } from "../../recommendationExplanations";
import type { State } from "../state";
import { containsCatalogData } from "../../productSources/catalogData";
import { MockExplanationProvider } from "../../recommendationExplanations/providers/mockExplanationProvider";

export type RecommendationExplanationExecutor = Pick<RecommendationExplanationService, "generate">;

const safeWarning = "Recommendation explanations are unavailable.";

export function createRecommendationExplanationNode(
  explanationService: RecommendationExplanationExecutor = new RecommendationExplanationService(createExplanationProvider()),
  localService: RecommendationExplanationExecutor = new RecommendationExplanationService(new MockExplanationProvider())
) {
  return async (state: State, config?: RunnableConfig) => {
    const rankedRecords = state.rankedProductRecords ?? [];
    if (rankedRecords.length === 0) return { recommendationExplanation: null };
    if (!state.requirements) throw new Error("Validated requirements are required for recommendation explanations.");
    if (config?.signal?.aborted) throw new DOMException("The recommendation request was cancelled.", "AbortError");

    try {
      const context = buildExplanationContext(state.query, state.requirements, rankedRecords);
      const options = config?.signal ? { signal: config.signal } : {};
      const result: RecommendationExplanationServiceResult = await (containsCatalogData(rankedRecords.map((record) => record.product)) ? localService : explanationService).generate(context, options);
      const explanation = result.explanation ? validateGroundedExplanation(result.explanation, context) : null;
      return {
        recommendationExplanation: explanation,
        explanationProvider: result.provider,
        explanationFallbackUsed: result.fallbackUsed,
        explanationDurationMs: result.durationMs,
        warnings: [...new Set([...(state.warnings ?? []), ...(result.warning ? [result.warning] : [])])]
      };
    } catch (error) {
      if (config?.signal?.aborted) throw error;
      return {
        recommendationExplanation: null,
        explanationProvider: "unknown",
        explanationFallbackUsed: false,
        warnings: [...new Set([...(state.warnings ?? []), safeWarning])]
      };
    }
  };
}

export const recommendationExplanationNode = createRecommendationExplanationNode();
