import type { ParsedRequirements } from "@buywise/contracts";
import type { NormalizedProductRecord } from "../productNormalization";
import { MAX_PENALTY, RANKING_WEIGHTS } from "./scoringConfig";
import { parseLaptopSpecifications } from "./specificationParser";
import type { ProductScoreBreakdown, RankingContext } from "./types";

const clamp = (value: number): number => Math.max(0, Math.min(100, value));
const uses = (requirements: ParsedRequirements): string[] => [...requirements.intendedUses, ...requirements.priorities].map((value) => value.toLowerCase());
export function scoreProduct(record: NormalizedProductRecord, requirements: ParsedRequirements, context: RankingContext): { breakdown: ProductScoreBreakdown; matchedSignals: string[]; missingSignals: string[] } {
  const product = record.product; const laptop = (requirements.category ?? product.category)?.toLowerCase() === "laptop"; const specs = parseLaptopSpecifications(product.specifications); const matched: string[] = []; const missing: string[] = []; const requested = uses(requirements);
  const relevance = product.category?.toLowerCase() === requirements.category?.toLowerCase() ? 100 : requirements.category ? 35 : 60;
  let budgetFit = 60; const max = requirements.budget.max; const min = requirements.budget.min;
  if (max !== null || min !== null) { if (product.price === null) { budgetFit = 20; missing.push("Price unavailable"); } else if (max !== null && product.price > max) { const ratio = (product.price - max) / max; budgetFit = ratio <= .1 ? 70 : ratio <= .25 ? 40 : 10; if (budgetFit >= 40) matched.push("Slightly over budget"); else missing.push("Severely over budget"); } else { budgetFit = min !== null && product.price < min ? 80 : 100; matched.push("Within budget"); } }
  let useCaseFit = 60; let specificationFit = 60;
  if (laptop) {
    const scores: number[] = [];
    for (const use of requested) { if (["coding", "office work", "editing", "content creation"].includes(use)) { scores.push(specs.ramGb === null ? 35 : specs.ramGb >= 16 ? 100 : 55); scores.push(specs.ssd === null ? 35 : specs.ssd ? 100 : 45); if (use === "coding" && specs.ramGb !== null && specs.ramGb >= 16) matched.push("16 GB RAM"); if (specs.ssd) matched.push("SSD storage"); } if (use === "gaming" || use === "editing" || use === "content creation") { scores.push(specs.dedicatedGpu === null ? 35 : specs.dedicatedGpu ? 100 : 45); if (specs.dedicatedGpu) matched.push("Dedicated GPU"); else if (specs.dedicatedGpu === null) missing.push("GPU information unavailable"); } if (use === "college" || use === "travel") { scores.push(specs.weightKg === null ? 35 : specs.weightKg <= 1.7 ? 100 : 55); scores.push(specs.battery ? 100 : 35); if (specs.weightKg === null) missing.push("Weight information unavailable"); if (!specs.battery) missing.push("Battery information unavailable"); } }
    if (scores.length) useCaseFit = scores.reduce((a, b) => a + b, 0) / scores.length;
    specificationFit = [specs.ramGb, specs.storageGb, specs.cpuFamily, specs.dedicatedGpu, specs.display].filter((value) => value !== null && value !== false).length / 5 * 100;
    if (!specs.display) missing.push("Display specifications unavailable");
  }
  const asked = [...requirements.constraints, ...requirements.priorities].map((value) => value.toLowerCase());
  const described = Object.entries(product.specifications).filter(([, value]) => !/^no$/i.test(value)).map(([key, value]) => `${key} ${value}`.toLowerCase());
  if (!laptop && asked.length && described.length) specificationFit = 40 + 60 * asked.filter((want) => described.some((spec) => spec.includes(want))).length / asked.length;
  let priorityFit = 60; const priorityScores = requirements.priorities.map((priority) => { const value = priority.toLowerCase(); if (value === "performance") return specs.cpuFamily || specs.ramGb ? 90 : 35; if (value === "battery") return specs.battery ? 90 : 35; if (value === "portability") return specs.weightKg === null ? 35 : specs.weightKg <= 1.7 ? 90 : 55; if (value === "display") return specs.display ? 90 : 35; if (value === "value") return product.price === null ? 35 : 80; return 60; }); if (priorityScores.length) priorityFit = priorityScores.reduce((a, b) => a + b, 0) / priorityScores.length;
  const ratingQuality = product.rating === null ? 35 : clamp(product.rating / 5 * 100); const reviewConfidence = product.reviewCount === null ? 35 : clamp(Math.log10(product.reviewCount + 1) / 5 * 100); const dataCompleteness = clamp(product.dataCompleteness * 100);
  let valueScore = 50; if (product.price !== null && context.minPrice !== null && context.maxPrice !== null && context.maxPrice > context.minPrice) valueScore = clamp(100 - ((product.price - context.minPrice) / (context.maxPrice - context.minPrice)) * 60); else if (product.price === null) valueScore = 35;
  let penalties = 0; if ((max !== null || min !== null) && product.price === null) penalties += 8; if (max !== null && product.price !== null && product.price > max * 1.25) penalties += 12; if (product.dataCompleteness < .35) penalties += 8; if (laptop && requested.some((use) => ["coding", "gaming", "editing"].includes(use)) && specs.ramGb === null) penalties += 4; penalties = Math.min(MAX_PENALTY, penalties);
  const weighted = relevance * RANKING_WEIGHTS.relevance + budgetFit * RANKING_WEIGHTS.budgetFit + useCaseFit * RANKING_WEIGHTS.useCaseFit + priorityFit * RANKING_WEIGHTS.priorityFit + ratingQuality * RANKING_WEIGHTS.ratingQuality + reviewConfidence * RANKING_WEIGHTS.reviewConfidence + specificationFit * RANKING_WEIGHTS.specificationFit + dataCompleteness * RANKING_WEIGHTS.dataCompleteness + valueScore * RANKING_WEIGHTS.valueScore;
  const breakdown = { relevance, budgetFit, useCaseFit, priorityFit, ratingQuality, reviewConfidence, specificationFit, dataCompleteness, valueScore, penalties, total: clamp(weighted - penalties) };
  return { breakdown, matchedSignals: [...new Set(matched)], missingSignals: [...new Set(missing)] };
}
