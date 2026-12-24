import type { ParsedRequirements } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import { isUsedGoods, matchesAudience, matchesProduct, wantsUsedGoods } from "./productMatch";

/** How far over the maximum a product may be and still be shown, separately. */
export const SLIGHTLY_OVER_RATIO = 0.1;

const rupees = (value: number): string => `₹${value.toLocaleString("en-IN")}`;
const count = (value: number, text: string): string => `${value} ${value === 1 ? "result" : "results"} ${text}`;

export function applyRequestRules(ranked: RankedProductRecord[], requirements: ParsedRequirements): { records: RankedProductRecord[]; slightlyOver: RankedProductRecord[]; warnings: string[] } {
  const warnings: string[] = [];
  const terms = requirements.productTerms;
  // Demo products are already chosen by exact category, so title matching is for real sources.
  const matching = ranked.filter((record) => record.product.source === "mock" || terms === undefined || (matchesProduct(record.product.title, terms)
    && matchesAudience(record.product.title, requirements.constraints) && (wantsUsedGoods(requirements.constraints) || !isUsedGoods(record.product.title))));
  if (terms?.length === 0 && ranked.length > matching.length) warnings.push("I couldn't tell which product you're looking for, so nothing is recommended. Try naming it.");
  else if (ranked.length > matching.length) warnings.push(count(ranked.length - matching.length, "that didn't match your request were left out."));

  const max = requirements.budget.max;
  if (max === null) return { records: matching, slightlyOver: [], warnings };
  const records = matching.filter((record) => record.product.price !== null && record.product.price <= max);
  const slightlyOver = matching.filter((record) => record.product.price !== null && record.product.price > max && record.product.price <= max * (1 + SLIGHTLY_OVER_RATIO) + 1e-6);
  const unpriced = matching.filter((record) => record.product.price === null).length;
  const farOver = matching.length - records.length - slightlyOver.length - unpriced;
  if (farOver > 0) warnings.push(count(farOver, "far above your budget were left out."));
  if (unpriced > 0) warnings.push(count(unpriced, "with no listed price were left out, because the budget couldn't be checked."));
  if (matching.length > 0 && records.length === 0) warnings.push(`Nothing matching your request was found within ${rupees(max)}.`);
  return { records, slightlyOver, warnings };
}
