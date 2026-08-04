import type { RecommendationSource } from "@buywise/contracts";
import type { SourceExecutionSummary } from "./productSourceOrchestrator";

export function toRecommendationSourceMetadata(summary: SourceExecutionSummary): RecommendationSource {
  const message = summary.warnings.length > 0 ? summary.warnings.slice(0, 2).join(" ").slice(0, 240) : null;
  return { name: summary.name, status: summary.status, productCount: summary.productCount, message };
}
