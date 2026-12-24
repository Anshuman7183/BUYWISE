// Moved out of src/services/recommendationService.ts.
import { app } from "../langgraph/graph";
import type { ParsedRequirements } from "@buywise/contracts";

export interface LegacyRecommendationResult {
  finalProducts: unknown[];
}

export async function executeRecommendation(query: string, requirements?: ParsedRequirements): Promise<LegacyRecommendationResult> {
  const result = await app.invoke({ query, requirements, amazonProducts: [], flipkartProducts: [], reviewedProducts: [], rankedProducts: [], finalProducts: [], messages: [] });
  return { finalProducts: Array.isArray(result.finalProducts) ? result.finalProducts : [] };
}
