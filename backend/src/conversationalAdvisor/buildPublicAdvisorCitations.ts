import { AdvisorCitationSchema, type AdvisorCitation } from "@buywise/contracts";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";

const MAX_EXCERPT = 300;
const excerpt = (value: string): string => {
  const normalized = value.trim().replace(/\s+/g, " ");
  if (normalized.length <= MAX_EXCERPT) return normalized;
  const leading = normalized.slice(0, MAX_EXCERPT);
  const sentenceEnd = Math.max(leading.lastIndexOf(". "), leading.lastIndexOf("! "), leading.lastIndexOf("? "));
  const cut = sentenceEnd >= 80 ? leading.slice(0, sentenceEnd + 1) : leading.trimEnd();
  return `${cut}…`;
};

export function buildPublicAdvisorCitations(evidence: AdvisorKnowledgeEvidence[], referencedKnowledgeIds: string[]): AdvisorCitation[] {
  const requested = new Set(referencedKnowledgeIds);
  const output: AdvisorCitation[] = [];
  for (const item of evidence) {
    if (output.length >= 4 || !requested.has(item.citationId)) continue;
    const citation = AdvisorCitationSchema.parse({ citationId: item.citationId, category: item.category.toLowerCase(), documentId: item.documentId, documentVersion: item.documentVersion, documentTitle: item.title, sectionId: item.sectionId, sectionHeading: item.heading, excerpt: excerpt(item.content), source: { type: "buywise_internal", label: item.source.label, url: null }, corpusId: item.corpusId, corpusVersion: item.corpusVersion });
    if (!output.some((existing) => existing.citationId === citation.citationId)) output.push(citation);
  }
  return output;
}

export { excerpt as buildAdvisorCitationExcerpt };
