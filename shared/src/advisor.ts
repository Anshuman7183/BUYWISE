import { z } from "zod";
import { ParsedRequirementsSchema } from "./search.js";
import { ProductSchema } from "./product.js";
import { RecommendationExplanationSchema } from "./recommendation.js";
import { ComparisonResponseSchema } from "./comparison.js";
import { AdvisorCitationSchema } from "./advisorCitation.js";
import type { AdvisorCitation } from "./advisorCitation.js";

const Text = z.string().trim().min(1).max(800);
const Id = z.string().trim().min(1).max(160);
const SessionId = z.string().uuid();
export const AdvisorHistoryMessageSchema = z.object({ role: z.enum(["user", "assistant"]), content: Text }).strict();
export type AdvisorHistoryMessage = z.infer<typeof AdvisorHistoryMessageSchema>;
/** Every option on the page: up to 10 ranked, plus up to 4 selected near misses. */
export const ADVISOR_MAX_PRODUCTS = 14;
export const AdvisorRequestSchema = z.object({ originalQuery: Text, requirements: ParsedRequirementsSchema, products: z.array(ProductSchema).max(ADVISOR_MAX_PRODUCTS), selectedProductIds: z.array(Id).max(4), recommendationExplanation: RecommendationExplanationSchema.nullable(), comparison: ComparisonResponseSchema.nullable(), history: z.array(AdvisorHistoryMessageSchema).max(6), message: Text, sessionId: SessionId.nullable().optional(), resetSession: z.boolean().optional() }).strict().superRefine((request, ctx) => {
  const products = new Set(request.products.map((product) => product.id));
  const keys = new Set<string>();
  request.products.forEach((product, index) => { if (keys.has(product.canonicalKey)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["products", index, "canonicalKey"], message: "Canonical keys must be unique." }); keys.add(product.canonicalKey); });
  if (new Set(request.products.map((product) => product.id)).size !== request.products.length) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["products"], message: "Product IDs must be unique." });
  request.selectedProductIds.forEach((id, index) => { if (!products.has(id)) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["selectedProductIds", index], message: "Selected product must exist in products." }); });
  if (request.recommendationExplanation && request.recommendationExplanation.products.some((product) => !products.has(product.productId))) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["recommendationExplanation"], message: "Explanation references an unknown product." });
  if (request.comparison && request.comparison.products.some((product) => !products.has(product.id))) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["comparison"], message: "Comparison references an unknown product." });
});
export type AdvisorRequest = z.infer<typeof AdvisorRequestSchema>;
export const AdvisorReplySchema = z.object({ answer: Text, referencedProductIds: z.array(Id).max(4), nextAction: z.enum(["none", "new_search", "compare_selected"]), suggestedQuery: z.string().trim().min(1).max(240).nullable() }).strict();
export type AdvisorReply = z.infer<typeof AdvisorReplySchema>;
export const AdvisorResponseSchema = z.object({ reply: AdvisorReplySchema.nullable(), citations: z.array(AdvisorCitationSchema).max(4).optional().default([]), warning: z.string().trim().min(1).max(240).nullable(), generatedAt: z.string().datetime({ offset: true }), sessionId: SessionId.nullable().optional() }).strict();
export type AdvisorResponse = z.infer<typeof AdvisorResponseSchema>;
