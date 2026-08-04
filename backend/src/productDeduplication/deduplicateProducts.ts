import { ProductSchema } from "@buywise/contracts";
import type { NormalizedProductRecord } from "../productNormalization";
import { mergeDuplicateRecords } from "./mergeDuplicateRecords";
import { sameListing } from "./listingIdentity";
import type { ProductDeduplicationResult } from "./types";

export function deduplicateProducts(records: NormalizedProductRecord[]): ProductDeduplicationResult {
  const output: NormalizedProductRecord[] = []; const warnings: string[] = []; let duplicateCount = 0;
  for (const input of records) {
    const index = output.findIndex((existing) => sameListing(existing, input));
    if (index < 0) { if (ProductSchema.safeParse(input.product).success) output.push({ product: input.product, provenance: input.provenance.map((item) => ({ ...item })) }); else warnings.push("A product was omitted because it failed canonical validation."); continue; }
    const existing = output[index];
    if (!existing) continue;
    const merged = mergeDuplicateRecords(existing, input); output[index] = merged.record; warnings.push(...merged.warnings); duplicateCount++;
  }
  return { records: output, warnings: [...new Set(warnings)], inputCount: records.length, outputCount: output.length, duplicateCount };
}
