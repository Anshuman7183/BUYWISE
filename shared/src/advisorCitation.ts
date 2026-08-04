import { z } from "zod";

const Bounded = (max: number) => z.string().trim().min(1).max(max);
const CitationId = z.string().regex(/^kch_[a-f0-9]{24}$/);
const Source = z.object({ type: z.literal("buywise_internal"), label: Bounded(120), url: z.null() }).strict();

export const AdvisorCitationSchema = z.object({
  citationId: CitationId,
  category: z.string().regex(/^[a-z0-9][a-z0-9_-]{0,79}$/),
  documentId: Bounded(120),
  documentVersion: Bounded(80),
  documentTitle: Bounded(220),
  sectionId: Bounded(120),
  sectionHeading: Bounded(220),
  excerpt: Bounded(320),
  source: Source,
  corpusId: Bounded(120),
  corpusVersion: Bounded(80)
}).strict();
export type AdvisorCitation = z.infer<typeof AdvisorCitationSchema>;
