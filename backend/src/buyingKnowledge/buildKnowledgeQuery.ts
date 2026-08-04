import { BuyingKnowledgeError } from "./errors";
import { knowledgeTokens, normalizeKnowledgeTerm } from "./normalizeKnowledge";
import type { BuiltKnowledgeQuery, KnowledgeQueryInput } from "./types";

const SYNONYMS: Record<string, string[]> = {
  ram: ["memory"], memory: ["ram"], ssd: ["storage"], storage: ["ssd"], screen: ["display"], display: ["screen"], programming: ["coding"], development: ["coding"], coding: ["programming", "development"], portable: ["portability"], portability: ["portable"], graphics: ["gpu"], gpu: ["graphics"]
};

export function buildKnowledgeQuery(input: KnowledgeQueryInput): BuiltKnowledgeQuery {
  const original = normalizeKnowledgeTerm(input.originalQuery.slice(0, 500));
  if (!original) throw new BuyingKnowledgeError("KNOWLEDGE_QUERY_INVALID");
  const category = normalizeKnowledgeTerm((input.category ?? input.requirements.category ?? "").slice(0, 80)) || null;
  const uses = [...input.requirements.intendedUses, ...input.requirements.priorities, ...input.requirements.constraints].map((value) => normalizeKnowledgeTerm(value.slice(0, 120))).filter(Boolean);
  const followUp = normalizeKnowledgeTerm((input.followUpQuestion ?? "").slice(0, 500));
  const baseTerms = [...knowledgeTokens(original), ...(category ? knowledgeTokens(category) : []), ...uses.flatMap(knowledgeTokens), ...knowledgeTokens(followUp)];
  const terms: string[] = [];
  for (const term of baseTerms) {
    if (!terms.includes(term)) terms.push(term);
    for (const synonym of SYNONYMS[term] ?? []) if (!terms.includes(synonym)) terms.push(synonym);
    if (terms.length >= 64) break;
  }
  if (baseTerms.includes("battery") && baseTerms.includes("life") && !terms.includes("battery")) terms.push("battery");
  return { query: [original, category, ...uses, followUp].filter(Boolean).join(" ").slice(0, 1200), terms: terms.slice(0, 64), category, useCaseTerms: [...new Set(uses.flatMap(knowledgeTokens))].slice(0, 20) };
}
