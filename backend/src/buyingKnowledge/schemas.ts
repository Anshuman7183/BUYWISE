import { z } from "zod";
import { containsControlCharacters, normalizeKnowledgeTag } from "./normalizeKnowledge";
import type { KnowledgeChunk, KnowledgeChunkEmbedding, KnowledgeCorpusManifest, KnowledgeDocument, KnowledgeRetrievalResult, KnowledgeSource } from "./types";

const clean = (min: number, max: number): z.ZodType<string> => z.string().trim().min(min).max(max).refine((value) => !containsControlCharacters(value), "Control characters are not allowed.");
const id: z.ZodType<string> = z.string().trim().min(1).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).refine((value) => !containsControlCharacters(value));
const version: z.ZodType<string> = z.string().trim().min(1).max(40).regex(/^[0-9]{4}(?:\.[0-9]{1,2}){1,2}$|^[0-9]+\.[0-9]+\.[0-9]+$/);
const tag: z.ZodType<string> = z.string().trim().min(1).max(50).refine((value) => !containsControlCharacters(value) && value === normalizeKnowledgeTag(value), "Tags must be normalized lowercase values.");
const unique = (schema: z.ZodType<string>, maximum = 20, minimum = 0): z.ZodType<string[]> => z.array(schema).min(minimum).max(maximum).superRefine((values, ctx) => { if (new Set(values).size !== values.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Values must be unique." }); });

const relativeDocumentPath = clean(1, 180).refine((value) => !value.includes("\\") && !value.startsWith("/") && !/^[A-Za-z]:/.test(value) && value.split("/").every((part) => part && part !== "." && part !== "..") && value.endsWith(".json"), "Document path must be a safe relative JSON path.");
export const KnowledgeCorpusManifestSchema: z.ZodType<KnowledgeCorpusManifest> = z.object({ schemaVersion: z.literal(1), corpusId: id, corpusVersion: version, title: clean(1, 160), description: clean(1, 500), defaultLocale: z.literal("en-IN"), documentFiles: unique(relativeDocumentPath, 100, 1) }).strict();

export const KnowledgeSourceSchema: z.ZodType<KnowledgeSource> = z.object({ type: z.literal("buywise_internal"), label: clean(1, 120), url: z.null() }).strict();
export const KnowledgeSectionSchema = z.object({ sectionId: id, heading: clean(1, 160), content: clean(20, 6000), tags: unique(tag, 12) }).strict();
export const KnowledgeDocumentSchema: z.ZodType<KnowledgeDocument> = z.object({ schemaVersion: z.literal(1), documentId: id, version, category: tag, title: clean(1, 180), summary: clean(1, 600), locale: z.literal("en-IN"), tags: unique(tag, 16), source: KnowledgeSourceSchema, sections: z.array(KnowledgeSectionSchema).min(1).max(30) }).strict().superRefine((document, ctx) => {
  const ids = document.sections.map((section) => section.sectionId);
  if (new Set(ids).size !== ids.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections"], message: "Section IDs must be unique." });
  if (document.sections.reduce((sum, section) => sum + section.content.length, 0) > 30000) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["sections"], message: "Document content is too large." });
});

export const KnowledgeChunkSchema: z.ZodType<KnowledgeChunk> = z.object({ chunkId: z.string().regex(/^kch_[a-f0-9]{24}$/), corpusId: id, corpusVersion: version, documentId: id, documentVersion: version, category: tag, title: clean(1, 180), sectionId: id, heading: clean(1, 160), content: clean(1, 1200), tags: unique(tag, 20), source: KnowledgeSourceSchema }).strict();
export const KnowledgeChunkEmbeddingSchema: z.ZodType<KnowledgeChunkEmbedding> = z.object({ embeddingId: z.string().regex(/^kemb_[a-f0-9]{24}$/), chunkId: z.string().regex(/^kch_[a-f0-9]{24}$/), corpusId: id, corpusVersion: version, documentId: id, documentVersion: version, provider: clean(1, 40), model: clean(1, 100), dimensions: z.number().int().min(1).max(2048), implementationVersion: clean(1, 40), contentHash: z.string().regex(/^[a-f0-9]{64}$/), vector: z.array(z.number().finite()).max(2048) }).strict();
export const KnowledgeRetrievalHitSchema = z.object({ chunk: KnowledgeChunkSchema, score: z.number().finite().nonnegative(), matchedTerms: unique(tag, 16) }).strict();
export const KnowledgeRetrievalResultSchema: z.ZodType<KnowledgeRetrievalResult> = z.object({ query: z.string().trim().max(1200), hits: z.array(KnowledgeRetrievalHitSchema).max(10), corpusId: id, corpusVersion: version, warning: z.string().trim().min(1).max(240).nullable(), durationMs: z.number().finite().nonnegative(), retrievalMode: z.enum(["lexical", "hybrid", "lexical_fallback"]).optional(), embeddingProvider: z.string().trim().min(1).max(40).nullable().optional() }).strict();
