import { ProductSchema, type ParsedRequirements } from "@buywise/contracts";
import type { NormalizedProductRecord } from "../productNormalization";
import { demoNotes, isDemoRecord, rankDemoProducts } from "./demoRanking";
import { scoreProduct } from "./scoreProduct";
import type { ProductRankingResult, RankedProductRecord } from "./types";

export function rankProducts(records: NormalizedProductRecord[], requirements: ParsedRequirements, query = ""): ProductRankingResult {
  if (!records.length) return { records: [], warnings: [], inputCount: 0, outputCount: 0 };
  // The demo catalogue has comparable specs; live results mostly don't, and keep the generic score.
  if (records.every(isDemoRecord)) {
    const demo = rankDemoProducts(records, requirements, query).sort((a, b) => b.ranking.score - a.ranking.score || a.product.price! - b.product.price!);
    demo.forEach((record, index) => { record.ranking.position = index + 1; });
    return { records: demo, warnings: [], notes: demoNotes(records, query, requirements), inputCount: records.length, outputCount: demo.length };
  }
  const prices = records.map((record) => record.product.price).filter((price): price is number => price !== null); const context = { minPrice: prices.length ? Math.min(...prices) : null, maxPrice: prices.length ? Math.max(...prices) : null }; const warnings: string[] = [];
  if ((requirements.category ?? "").toLowerCase() !== "laptop") warnings.push("Detailed scoring is unavailable for this product type, so generic scoring was used.");
  const ranked: RankedProductRecord[] = records.filter((record) => ProductSchema.safeParse(record.product).success).map((record) => { const score = scoreProduct(record, requirements, context); return { ...record, ranking: { position: 0, score: score.breakdown.total, breakdown: score.breakdown, matchedSignals: score.matchedSignals, missingSignals: score.missingSignals } }; });
  ranked.sort((a, b) => b.ranking.score - a.ranking.score || b.ranking.breakdown.budgetFit - a.ranking.breakdown.budgetFit || b.product.dataCompleteness - a.product.dataCompleteness || (b.product.rating ?? -1) - (a.product.rating ?? -1) || a.product.canonicalKey.localeCompare(b.product.canonicalKey)); ranked.forEach((record, index) => { record.ranking.position = index + 1; });
  return { records: ranked, warnings, inputCount: records.length, outputCount: ranked.length };
}
