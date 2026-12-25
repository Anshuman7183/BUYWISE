import { sampleCatalogue } from "../demo/sampleCatalogue";
import type { ParsedRequirements } from "@buywise/contracts";
import type { NormalizedProductRecord } from "../productNormalization";
import { CHEAPNESS_ASKED, DEMO_RULES, REAL_BRANDS, UNCHECKABLE, type LimitRule, type SpecRule } from "./demoRankingRules";
import type { RankedProductRecord } from "./types";

const categoryOf = new Map(sampleCatalogue.categories.flatMap((category) => category.products.map((product) => [product.title, category.id] as const)));
export const isDemoRecord = (record: NormalizedProductRecord): boolean => record.product.source === "mock" && categoryOf.has(record.product.title);

const rupees = (value: number): string => `₹${value.toLocaleString("en-IN")}`;

/** A spec as a number that can be compared, or null. */
function measure(value: string | undefined, rule: Pick<SpecRule, "tiers">): number | null {
  if (value === undefined) return null;
  if (rule.tiers) { const text = value.toLowerCase(); const exact = rule.tiers.findIndex((entry) => entry.toLowerCase() === text); const tier = exact >= 0 ? exact : rule.tiers.findIndex((entry) => text.endsWith(entry.toLowerCase())); return tier < 0 ? null : tier; }
  const found = /(\d+(?:\.\d+)?)\s*(tb)?/i.exec(value);
  return found ? Number(found[1]) * (found[2] ? 1000 : 1) : null;
}

function unmetLimit(spec: Record<string, string>, limit: LimitRule, text: string): string | null {
  const found = limit.pattern.exec(text);
  if (!found) return null;
  const asked = found.slice(1).find(Boolean);
  const value = spec[limit.key] ?? "";
  if (limit.test === "match") return limit.value!.test(value) ? null : limit.missing;
  const actual = measure(value, {});
  const wanted = Number(asked) * (/tb/i.test(found[0]) ? 1000 : 1);
  // A "15 inch" request includes a 15.6 inch screen.
  const meets = actual !== null && (limit.test === "atLeast" ? actual >= wanted : /inch/i.test(found[0]) ? Math.abs(actual - wanted) < 0.7 : actual === wanted);
  return meets ? null : limit.missing.replace("{}", asked!);
}

/** Lines for what the request asks that the sample data cannot answer. */
export function demoNotes(records: NormalizedProductRecord[], query: string, requirements: ParsedRequirements): string[] {
  const text = [query, ...requirements.constraints].join(" ");
  const notes: string[] = [];
  if (text.match(REAL_BRANDS)) notes.push("The demo has no real brands, so these are samples.");
  const rules = DEMO_RULES[categoryOf.get(records[0]!.product.title)!]!;
  const known = (value: string) => rules.limits.some((limit) => limit.pattern.test(value)) || rules.specs.some((spec) => spec.asked.test(value))
    || CHEAPNESS_ASKED.test(value) || /\b(under|below|above|within|max|min|budget|inr|rs|good|best)\b|₹/i.test(value) || Boolean(value.match(REAL_BRANDS)) || Boolean(value.match(UNCHECKABLE));
  const found = [...(text.match(UNCHECKABLE) ?? []), ...[...requirements.constraints, ...requirements.priorities].filter((value) => !known(value))].map((value) => value.toLowerCase().replace(/’/g, "'"));
  if (found.length) notes.push(`The sample data can't check: ${[...new Set(found)].join(", ")}.`);
  return notes;
}

/**
 * Scores demo products on what was asked. Specs are compared among the products
 * that fit the budget and every hard requirement.
 */
export function rankDemoProducts(records: NormalizedProductRecord[], requirements: ParsedRequirements, query: string): RankedProductRecord[] {
  const rules = DEMO_RULES[categoryOf.get(records[0]!.product.title)!]!;
  const request = [query, ...requirements.constraints, ...requirements.priorities].join(" ");
  const { min, max } = requirements.budget;
  const unmet = new Map(records.map((record) => [record, rules.limits.flatMap((limit) => unmetLimit(record.product.specifications, limit, request) ?? [])]));
  const inBudget = (price: number) => (max === null || price <= max) && (min === null || price >= min);
  const eligible = records.filter((record) => inBudget(record.product.price!) && !unmet.get(record)!.length);
  const pool = eligible.length ? eligible : records;
  const cheapest = Math.min(...pool.map((record) => record.product.price!));
  const dearest = Math.max(...pool.map((record) => record.product.price!));
  const budgetWords = max === null && min === null ? "of these samples" : "in your budget";

  const range = (spec: SpecRule) => {
    const values = pool.flatMap((record) => measure(record.product.specifications[spec.key], spec) ?? []);
    return values.length ? { low: Math.min(...values), high: Math.max(...values) } : null;
  };
  /** 0 (worst in the pool) to 1 (best in the pool). */
  const standing = (record: NormalizedProductRecord, spec: SpecRule): number | null => {
    const value = measure(record.product.specifications[spec.key], spec);
    const span = range(spec);
    if (value === null || !span) return null;
    if (span.high === span.low) return 1;
    const share = Math.min(1, Math.max(0, (value - span.low) / (span.high - span.low)));
    return spec.lowerIsBetter ? 1 - share : share;
  };
  const average = (record: NormalizedProductRecord, specs: SpecRule[]) => specs.reduce((sum, spec) => sum + (standing(record, spec) ?? 0), 0) / Math.max(1, specs.length);

  const priorities = rules.specs.filter((spec) => spec.asked.test(request));
  const wantsCheap = CHEAPNESS_ASKED.test(request);

  const scored = records.map((record) => {
    const price = record.product.price!;
    const cheapness = dearest === cheapest ? 1 : Math.min(1, Math.max(0, (dearest - price) / (dearest - cheapest)));
    const overall = average(record, rules.specs);
    const priority = average(record, priorities);
    // A named priority counts for far more than a low price. With none, balance specs and price.
    const total = 100 * (priorities.length ? 0.75 * priority + 0.15 * overall + 0.1 * cheapness : wantsCheap ? 0.3 * overall + 0.7 * cheapness : 0.6 * overall + 0.4 * cheapness);

    const strengths: string[] = [];
    const tradeoffs: string[] = [];
    if (price > cheapest) tradeoffs.push(`Costs ${rupees(price - cheapest)} more than the cheapest option`);
    for (const spec of priorities.length ? priorities : rules.specs) {
      const value = record.product.specifications[spec.key];
      const share = standing(record, spec);
      if (value === undefined || share === null) continue;
      const said = spec.say.replace("{}", value);
      const best = spec.tiers ? "best" : spec.lowerIsBetter ? "lowest" : "highest";
      const leader = pool.find((other) => standing(other, spec) === 1)!.product.specifications[spec.key]!;
      const span = range(spec)!;
      // "Highest" means nothing when every option has the same value.
      if (span.high === span.low) { if (pool.length > 1 && priorities.length) strengths.push(`${said}, like every option that fits`); }
      else if (share === 1) strengths.push(`${said}, the ${best} ${budgetWords}`);
      else {
        if (priorities.length) strengths.push(said);
        tradeoffs.push(`The ${best} ${spec.key === spec.key.toUpperCase() ? spec.key : spec.key.toLowerCase()} ${budgetWords} is ${leader}`);
      }
    }
    if (price === cheapest) strengths.push(`The cheapest option ${budgetWords}`);
    // Nothing stands out: state the facts, without a comparison.
    if (!strengths.length) strengths.push(...rules.specs.flatMap((spec) => record.product.specifications[spec.key] ? spec.say.replace("{}", record.product.specifications[spec.key]!) : []).slice(0, 2));

    const missing = unmet.get(record)!;
    const budgetFit = inBudget(price) ? 100 : 70;
    const breakdown = { relevance: 100, budgetFit, useCaseFit: priority * 100, priorityFit: priority * 100, ratingQuality: 0, reviewConfidence: 0, specificationFit: overall * 100, dataCompleteness: record.product.dataCompleteness * 100, valueScore: cheapness * 100, penalties: 0, total };
    const product: typeof record.product = missing.length ? { ...record.product, doesNotMatch: missing.join(", ") } : record.product;
    return { ...record, product, ranking: { position: 0, score: total, breakdown, matchedSignals: strengths.slice(0, 3), missingSignals: tradeoffs.slice(0, 2), unmet: missing } };
  });

  // When the top pick costs over twice the cheapest match, point out a cheaper good choice too.
  const matches = scored.filter((record) => inBudget(record.product.price!) && !record.ranking.unmet.length).sort((a, b) => b.ranking.score - a.ranking.score);
  const top = matches[0];
  if (top && top.product.price! > 2 * cheapest) {
    const worth = (record: (typeof scored)[number]) => (priorities.length ? record.ranking.breakdown.priorityFit : record.ranking.breakdown.specificationFit) + record.ranking.breakdown.valueScore;
    const best = matches.filter((record) => record.product.price! < top.product.price!).sort((a, b) => worth(b) - worth(a))[0]!;
    best.product = { ...best.product, bestValue: `${rupees(top.product.price! - best.product.price!)} less than the top pick, with ${best.ranking.matchedSignals[0]!}`.replace("with The cheapest", "and the cheapest") };
  }
  return scored;
}

/**
 * Ranks a few selected samples against their whole category, as the results page does.
 * Otherwise "the cheapest in your budget" would only mean the cheapest of the selection.
 */
export function rankDemoSelection(selected: NormalizedProductRecord[], requirements: ParsedRequirements, query: string): { records: RankedProductRecord[]; warnings: string[] } {
  const titles = new Set(selected.map((record) => record.product.title));
  const category = sampleCatalogue.categories.find((entry) => entry.id === categoryOf.get(selected[0]!.product.title))!;
  const kinds = new Set(category.products.filter((product) => titles.has(product.title)).map((product) => product.kind));
  const others = category.products.filter((product) => kinds.has(product.kind) && !titles.has(product.title))
    .map((product) => ({ ...selected[0]!, product: { ...selected[0]!.product, id: product.id, title: product.title, price: product.price, specifications: product.specifications } }));
  const { max, min } = requirements.budget;
  const fits = ({ product, ranking }: RankedProductRecord) => Number(!ranking.unmet?.length && (max === null || product.price! <= max) && (min === null || product.price! >= min));
  const records = rankDemoProducts([...selected, ...others], requirements, query).filter((record) => titles.has(record.product.title))
    .sort((a, b) => fits(b) - fits(a) || b.ranking.score - a.ranking.score || a.product.price! - b.product.price!);
  return { records, warnings: [] };
}
