import { z } from "zod";
import type { AdvisorKnowledgeEvidence, AdvisorKnowledgeRetrieval } from "./advisorKnowledgeTypes";

const Source = z.object({ type: z.literal("buywise_internal"), label: z.string().trim().min(1).max(120), url: z.null() }).strict();
export const AdvisorKnowledgeEvidenceSchema = z.object({
  citationId: z.string().regex(/^kch_[a-f0-9]{24}$/), chunkId: z.string().regex(/^kch_[a-f0-9]{24}$/), corpusId: z.string().trim().min(1).max(120), corpusVersion: z.string().trim().min(1).max(80), documentId: z.string().trim().min(1).max(120), documentVersion: z.string().trim().min(1).max(80), category: z.string().trim().min(1).max(80), title: z.string().trim().min(1).max(220), sectionId: z.string().trim().min(1).max(120), heading: z.string().trim().min(1).max(220), content: z.string().trim().min(1).max(1200), source: Source
}).strict();
export const AdvisorKnowledgeRetrievalSchema = z.object({ evidence: z.array(AdvisorKnowledgeEvidenceSchema).max(4), retrievalMode: z.enum(["lexical", "hybrid", "lexical_fallback"]), warning: z.string().trim().min(1).max(240).nullable() }).strict();

export function validateAdvisorKnowledgeEvidence(value: unknown): AdvisorKnowledgeEvidence[] {
  const parsed = z.array(AdvisorKnowledgeEvidenceSchema).max(4).parse(value);
  const ids = new Set<string>();
  for (const item of parsed) { if (ids.has(item.citationId)) throw new Error("Duplicate advisor knowledge evidence."); ids.add(item.citationId); }
  return parsed as AdvisorKnowledgeEvidence[];
}
export function validateAdvisorKnowledgeRetrieval(value: unknown): AdvisorKnowledgeRetrieval { return AdvisorKnowledgeRetrievalSchema.parse(value); }
