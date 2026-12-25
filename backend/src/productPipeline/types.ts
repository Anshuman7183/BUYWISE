import type { ParsedRequirements, RecommendationSource } from "@buywise/contracts";
import type { ProductSourceOrchestrator, MultiSourceProductResult } from "../productSources";
import type { NormalizedProductRecord, ProductNormalizationResult } from "../productNormalization";
import type { ProductDeduplicationResult } from "../productDeduplication";
import type { ProductRankingResult, RankedProductRecord } from "../productRanking";

export type ProductPipelineRequest = { query: string; requirements: ParsedRequirements; limit?: number };
export type ProductPipelineOptions = { signal?: AbortSignal; timeoutMs?: number; now?: () => Date };
export type ProductPipelineResult = { status: "success" | "partial" | "failed"; slightlyOverRecords?: RankedProductRecord[]; closeRecords?: RankedProductRecord[]; records: RankedProductRecord[]; sources: RecommendationSource[]; warnings: string[]; metrics: { candidateCount: number; normalizedCount: number; rejectedCount: number; duplicateCount: number; rankedCount: number; finalCount: number; durationMs: number } };
export type ProductPipelineDependencies = { orchestrator: Pick<ProductSourceOrchestrator, "search">; normalizeBatch: (input: { candidates: import("../productSources").ProductCandidate[]; requirements: ParsedRequirements }, options: { source: string; clock: () => string }) => ProductNormalizationResult; deduplicate: (records: NormalizedProductRecord[]) => ProductDeduplicationResult; rank: (records: NormalizedProductRecord[], requirements: ParsedRequirements, query?: string) => ProductRankingResult };
export type { MultiSourceProductResult };
