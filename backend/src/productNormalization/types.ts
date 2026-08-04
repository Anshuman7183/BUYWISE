import type { Product, ParsedRequirements } from "@buywise/contracts";
import type { ProductCandidate } from "../productSources";

export type ProductProvenance = { source: string; sourceId: string | null; merchant: string | null; merchantUrl: string | null; productPageUrl: string | null };
export type NormalizedProductRecord = { product: Product; provenance: ProductProvenance[] };
export type ProductNormalizationResult = { records: NormalizedProductRecord[]; warnings: string[]; inputCount: number; outputCount: number; rejectedCount: number };
export type ProductNormalizationInput = { candidates: ProductCandidate[]; requirements: ParsedRequirements; source?: string };
