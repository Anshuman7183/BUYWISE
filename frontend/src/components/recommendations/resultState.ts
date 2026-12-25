import type { RecommendationResponse } from "@buywise/contracts";

export type ResultState = "options" | "near" | "declined" | "not-covered" | "too-low" | "source-failed" | "none";

/** Which screen a response needs, worked out from its data. */
export function resultState(response: RecommendationResponse): ResultState {
  if (response.products.length) return "options";
  if (response.demoExamples) return "not-covered";
  if (!response.sources.length) return "declined";
  if (response.sources.every((source) => source.status === "failed")) return "source-failed";
  if (response.closeMatches?.length || response.slightlyOverBudget?.length) return "near";
  return response.requirements.budget.max !== null ? "too-low" : "none";
}
