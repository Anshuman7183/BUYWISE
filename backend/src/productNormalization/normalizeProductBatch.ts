import type { ParsedRequirements } from "@buywise/contracts";
import type { ProductCandidate } from "../productSources";
import { normalizeCandidate } from "./normalizeCandidate";
import type { NormalizedProductRecord, ProductNormalizationResult } from "./types";

export function normalizeProductBatch(input: { candidates: ProductCandidate[]; requirements: ParsedRequirements }, options: { source: string; clock?: () => string }): ProductNormalizationResult {
  const fetchedAt = (options.clock ?? (() => new Date().toISOString()))();
  const records: NormalizedProductRecord[] = []; const warnings: string[] = []; let rejectedCount = 0;
  input.candidates.forEach((candidate) => { const result = normalizeCandidate(candidate, options.source, input.requirements, fetchedAt); if (result.record) records.push(result.record); else rejectedCount++; if (result.warning) warnings.push(result.warning); });
  return { records, warnings, inputCount: input.candidates.length, outputCount: records.length, rejectedCount };
}
