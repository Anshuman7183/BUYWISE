import type { ParsedRequirements } from "@buywise/contracts";
import { canonicalGraph } from "../langgraph/canonicalGraph";
import type { RecommendationSource, Product, RecommendationExplanation } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";

export interface CanonicalRecommendationResult {
  products: Product[];
  rankedProductRecords: RankedProductRecord[];
  slightlyOverBudget: Product[];
  closeMatches?: Product[];
  sources: RecommendationSource[];
  warnings: string[];
  status: "success" | "partial" | "failed";
  explanation: RecommendationExplanation | null;
  explanationProvider?: string;
  explanationFallbackUsed?: boolean;
  explanationDurationMs?: number;
}

export interface CanonicalGraphExecutor {
  invoke(input: { query: string; requirements: ParsedRequirements }, options?: { signal?: AbortSignal }): Promise<{ closeMatches?: Product[] | undefined; slightlyOverBudget?: Product[] | undefined; products?: Product[] | undefined; rankedProductRecords?: RankedProductRecord[] | undefined; sources?: RecommendationSource[] | undefined; warnings?: string[] | undefined; productPipelineStatus?: "success" | "partial" | "failed" | undefined; recommendationExplanation?: RecommendationExplanation | null | undefined; explanationProvider?: string | undefined; explanationFallbackUsed?: boolean | undefined; explanationDurationMs?: number | undefined }>;
}

export async function executeCanonicalRecommendation(query: string, requirements: ParsedRequirements, pipelineGraph: CanonicalGraphExecutor = canonicalGraph, options?: { signal?: AbortSignal }): Promise<CanonicalRecommendationResult> {
  const result = await pipelineGraph.invoke({ query, requirements }, options);
  return {
    products: Array.isArray(result.products) ? result.products : [],
    rankedProductRecords: Array.isArray(result.rankedProductRecords) ? result.rankedProductRecords : [],
    slightlyOverBudget: Array.isArray(result.slightlyOverBudget) ? result.slightlyOverBudget : [],
    closeMatches: Array.isArray(result.closeMatches) ? result.closeMatches : [],
    sources: Array.isArray(result.sources) ? result.sources : [],
    warnings: Array.isArray(result.warnings) ? result.warnings : [],
    status: result.productPipelineStatus ?? "failed",
    explanation: result.recommendationExplanation ?? null,
    ...(result.explanationProvider !== undefined ? { explanationProvider: result.explanationProvider } : {}),
    ...(result.explanationFallbackUsed !== undefined ? { explanationFallbackUsed: result.explanationFallbackUsed } : {}),
    ...(result.explanationDurationMs !== undefined ? { explanationDurationMs: result.explanationDurationMs } : {})
  };
}
