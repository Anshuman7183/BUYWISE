import type { RecommendationResponse } from "@buywise/contracts";

export function emptyMessage(sources: RecommendationResponse["sources"], hasSlightlyOver: boolean): string {
  if (sources.length > 0 && sources.every((source) => source.status === "failed")) return "The product search isn't working right now, so there is nothing to show. Please try again in a few minutes.";
  if (hasSlightlyOver) return "Nothing fits inside your budget. The closest options are below.";
  return "We have nothing suitable for this request, so we are not recommending anything.";
}
