import type { ParsedRequirements } from "@buywise/contracts";
import type { NormalizedProductRecord } from "../productNormalization";

export type ProductScoreBreakdown = { relevance: number; budgetFit: number; useCaseFit: number; priorityFit: number; ratingQuality: number; reviewConfidence: number; specificationFit: number; dataCompleteness: number; valueScore: number; penalties: number; total: number };
export type RankedProductRecord = NormalizedProductRecord & { ranking: { position: number; score: number; breakdown: ProductScoreBreakdown; matchedSignals: string[]; missingSignals: string[]; unmet?: string[] } };
export type ProductRankingResult = { records: RankedProductRecord[]; warnings: string[]; notes?: string[]; inputCount: number; outputCount: number };
export type RankingContext = { minPrice: number | null; maxPrice: number | null };
export type RankingInput = { record: NormalizedProductRecord; requirements: ParsedRequirements; context: RankingContext };
