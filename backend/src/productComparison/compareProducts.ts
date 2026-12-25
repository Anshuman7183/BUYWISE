import { randomUUID } from "node:crypto";
import { ComparisonResponseSchema, type ComparisonResponse, type ParsedRequirements, type Product } from "@buywise/contracts";
import { rankProducts } from "../productRanking";
import { isDemoRecord, rankDemoSelection } from "../productRanking/demoRanking";
import type { NormalizedProductRecord } from "../productNormalization";
import { buildComparisonCriteria } from "./buildComparisonCriteria";
import type { ComparisonOptions } from "./types";

const unique = (values: string[]) => [...new Set(values.filter(Boolean))].slice(0, 3);
export function compareProducts(products: Product[], requirements: ParsedRequirements, options: ComparisonOptions = {}): ComparisonResponse {
  const now = options.now ?? (() => new Date());
  const warnings: string[] = [];
  const criteria = buildComparisonCriteria(products);
  if (products.every((product) => product.price === null)) warnings.push("Every selected product is missing a current price.");
  if (products.every((product) => product.dataCompleteness < 0.5)) warnings.push("Too little factual data exists for meaningful differentiation.");
  if (!criteria.some((criterion) => criterion.key.startsWith("specification:"))) warnings.push("Structured specifications were not available for comparison.");
  const records: NormalizedProductRecord[] = products.map((product) => ({ product, provenance: [] }));
  let recommendation: ComparisonResponse["recommendation"] = { productId: null, summary: null, reasons: [], tradeoffs: [] };
  try {
    const ranked = records.every(isDemoRecord) ? rankDemoSelection(records, requirements, options.query ?? "") : rankProducts(records, requirements);
    const winner = ranked.records[0];
    if (winner) recommendation = { productId: winner.product.id, summary: "Best fit among the selected products for the stated requirements.", reasons: unique(winner.ranking.matchedSignals), tradeoffs: unique(winner.ranking.missingSignals) };
    warnings.push(...ranked.warnings);
  } catch { warnings.push("Deterministic comparison ranking was unavailable."); }
  const response = { comparisonId: options.comparisonId?.() ?? randomUUID(), products: [...products], criteria, recommendation, warnings: [...new Set(warnings)], generatedAt: now().toISOString() };
  return ComparisonResponseSchema.parse(response);
}
