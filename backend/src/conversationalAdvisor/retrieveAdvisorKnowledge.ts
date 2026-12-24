import type { ParsedRequirements, Product } from "@buywise/contracts";
import type { BuyingKnowledgeService } from "../buyingKnowledge/buyingKnowledgeService";
import type { KnowledgeRetrievalOptions, KnowledgeRetrievalResult } from "../buyingKnowledge/types";
import { AdvisorKnowledgeRetrievalSchema } from "./advisorKnowledgeSchemas";
import type { AdvisorKnowledgeEvidence, AdvisorKnowledgeRetrieval } from "./advisorKnowledgeTypes";

const WARNING = "Buying guidance was temporarily unavailable; this reply is based on the supplied product information.";
const clean = (value: string) => value.toLowerCase().trim().replace(/\s+/g, " ");
const laptopTerms = /\b(laptop|notebook|computer|coding|programming|college|ram|memory|ssd|storage|display|screen|battery|portable|portability|gpu|processor|cpu)\b/i;
const unrelated = new Set(["camera", "television", "tv", "phone", "smartphone", "refrigerator", "fridge", "headphone", "earbuds", "shoe", "chair"]);
function applies(input: { originalQuery: string; requirements: ParsedRequirements; products: Product[] }): boolean {
  const category = clean(input.requirements.category ?? "");
  const productCategories = input.products.map((p) => clean(p.category ?? ""));
  if (unrelated.has(category) || productCategories.some((value) => value && unrelated.has(value))) return false;
  if (category.includes("laptop") || category.includes("notebook") || productCategories.some((value) => value.includes("laptop") || value.includes("notebook"))) return true;
  if (category || input.requirements.productTerms?.length) return false; // the guide covers laptops only
  return laptopTerms.test(input.originalQuery);
}
function mapEvidence(result: KnowledgeRetrievalResult): AdvisorKnowledgeEvidence[] {
  const output: AdvisorKnowledgeEvidence[] = []; const seen = new Set<string>(); let remaining = 3200;
  for (const hit of result.hits.slice(0, 4)) {
    const chunk = hit.chunk; if (seen.has(chunk.chunkId) || remaining <= 0) continue;
    const content = chunk.content.trim().slice(0, Math.min(1000, remaining)); if (!content) continue;
    output.push({ citationId: chunk.chunkId, chunkId: chunk.chunkId, corpusId: chunk.corpusId, corpusVersion: chunk.corpusVersion, documentId: chunk.documentId, documentVersion: chunk.documentVersion, category: chunk.category, title: chunk.title, sectionId: chunk.sectionId, heading: chunk.heading, content, source: { type: "buywise_internal", label: chunk.source.label, url: null } });
    seen.add(chunk.chunkId); remaining -= content.length;
  }
  return output;
}
export type AdvisorKnowledgeRetriever = (input: { originalQuery: string; requirements: ParsedRequirements; products: Product[]; followUpQuestion: string }, options?: { signal?: AbortSignal }) => Promise<AdvisorKnowledgeRetrieval>;
export function createAdvisorKnowledgeRetriever(service: Pick<BuyingKnowledgeService, "retrieve">): AdvisorKnowledgeRetriever {
  return async (input, options = {}) => {
    if (!applies(input)) return { evidence: [], retrievalMode: "lexical", warning: null };
    if (options.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    try {
      const category = input.requirements.category ?? input.products.find((product) => product.category)?.category ?? null;
      const retrieval = await service.retrieve({ originalQuery: input.originalQuery, requirements: input.requirements, followUpQuestion: input.followUpQuestion, category }, { topK: 4, minimumScore: 3 } satisfies KnowledgeRetrievalOptions);
      return AdvisorKnowledgeRetrievalSchema.parse({ evidence: mapEvidence(retrieval), retrievalMode: retrieval.retrievalMode ?? "lexical", warning: retrieval.warning });
    } catch (error) {
      if (options.signal?.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
      return { evidence: [], retrievalMode: "lexical_fallback", warning: WARNING };
    }
  };
}
