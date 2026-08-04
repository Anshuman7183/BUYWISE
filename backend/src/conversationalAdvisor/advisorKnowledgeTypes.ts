import type { KnowledgeRetrievalMode } from "../buyingKnowledge/types";

export type AdvisorKnowledgeEvidence = {
  citationId: string;
  chunkId: string;
  corpusId: string;
  corpusVersion: string;
  documentId: string;
  documentVersion: string;
  category: string;
  title: string;
  sectionId: string;
  heading: string;
  content: string;
  source: { type: "buywise_internal"; label: string; url: null };
};

export type AdvisorKnowledgeRetrieval = {
  evidence: AdvisorKnowledgeEvidence[];
  retrievalMode: KnowledgeRetrievalMode;
  warning: string | null;
};
