import type { ParsedRequirements } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import { tooLowBudgetWarning } from "./declineRules";
import { isUsedGoods, matchesAudience, matchesProduct, wantsUsedGoods } from "./productMatch";

/** How far over the maximum a product may be and still be shown, separately. */
export const SLIGHTLY_OVER_RATIO = 0.1;

const rupees = (value: number): string => `₹${value.toLocaleString("en-IN")}`;
const count = (value: number, text: string): string => `${value} ${value === 1 ? "result" : "results"} ${text}`;

function applyBudgetRules(ranked: RankedProductRecord[], requirements: ParsedRequirements): { records: RankedProductRecord[]; slightlyOver: RankedProductRecord[]; warnings: string[] } {
  const warnings: string[] = [];
  const tooLow = tooLowBudgetWarning(requirements);
  if (tooLow) return { records: [], slightlyOver: [], warnings: [tooLow] };
  const terms = requirements.productTerms;
  // Demo products are already chosen by exact category, so title matching is for real sources.
  const matching = ranked.filter((record) => record.product.source === "mock" || terms === undefined || (matchesProduct(record.product.title, terms)
    && matchesAudience(record.product.title, requirements.constraints) && (wantsUsedGoods(requirements.constraints) || !isUsedGoods(record.product.title))));
  if (terms?.length === 0 && ranked.length > matching.length) warnings.push("I couldn't tell which product you're looking for, so nothing is recommended. Try naming it.");
  else if (ranked.length > matching.length) warnings.push(count(ranked.length - matching.length, "that didn't match your request were left out."));

  const { min, max } = requirements.budget;
  if (max === null && min === null) return { records: matching, slightlyOver: [], warnings };
  const priced = matching.filter((record) => record.product.price !== null);
  const enough = priced.filter((record) => min === null || record.product.price! >= min);
  const below = priced.length - enough.length;
  if (below > 0) warnings.push(count(below, `below your minimum of ${rupees(min!)} were left out.`));
  const unpriced = matching.length - priced.length;
  if (unpriced > 0) warnings.push(count(unpriced, "with no listed price were left out, because the budget couldn't be checked."));
  if (max === null) return { records: enough, slightlyOver: [], warnings };
  const records = enough.filter((record) => record.product.price! <= max);
  const slightlyOver = enough.filter((record) => record.product.price! > max && record.product.price! <= max * (1 + SLIGHTLY_OVER_RATIO) + 1e-6);
  const farOver = enough.length - records.length - slightlyOver.length;
  if (farOver > 0) warnings.push(count(farOver, "far above your budget were left out."));
  if (matching.length > 0 && records.length === 0) warnings.push(`Nothing matching your request was found within ${rupees(max)}.`);
  return { records, slightlyOver, warnings };
}

/** Products that miss a hard requirement are kept apart, within the budget. */
export function applyRequestRules(ranked: RankedProductRecord[], requirements: ParsedRequirements): ReturnType<typeof applyBudgetRules> & { close: RankedProductRecord[] } {
  const misses = (record: RankedProductRecord) => Boolean(record.ranking.unmet?.length);
  const result = applyBudgetRules(ranked.filter((record) => !misses(record)), requirements);
  const { min, max } = requirements.budget;
  const close = tooLowBudgetWarning(requirements) ? [] : ranked.filter((record) => misses(record)
    && (max === null || record.product.price! <= max) && (min === null || record.product.price! >= min));
  // "Nothing found" is wrong when close matches are about to be listed.
  if (close.length && !result.records.length) result.warnings = result.warnings.filter((warning) => !warning.startsWith("Nothing matching"));
  if (close.length && !result.records.length) result.warnings.push("Nothing within your budget meets every requirement.");
  return { ...result, close };
}
