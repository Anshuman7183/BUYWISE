import type { NormalizedProductRecord } from "../productNormalization";

export type ProductDeduplicationResult = { records: NormalizedProductRecord[]; warnings: string[]; inputCount: number; outputCount: number; duplicateCount: number };
