import { z } from "zod";
import type { ConversationalAdvisorContext, ConversationalAdvisorReply } from "./types";

export const ConversationalAdvisorReplySchema = z.object({ answer: z.string().trim().min(1).max(1200), referencedProductIds: z.array(z.string().trim().min(1).max(160)).max(4), referencedKnowledgeIds: z.array(z.string().trim().min(1).max(160)).max(4).default([]), nextAction: z.enum(["none", "new_search", "compare_selected"]), suggestedQuery: z.string().trim().min(1).max(240).nullable() }).strict();

export function validateGroundedAdvisorReply(value: unknown, context: ConversationalAdvisorContext): ConversationalAdvisorReply {
  const parsed = ConversationalAdvisorReplySchema.parse(value);
  const allowed = new Set(context.products.map((product) => product.productId));
  const uniqueIds = [...new Set(parsed.referencedProductIds)];
  if (uniqueIds.some((id) => !allowed.has(id))) throw new Error("Advisor reply referenced an unknown product.");
  const orderedIds = context.products.map((product) => product.productId).filter((id) => uniqueIds.includes(id));
  const evidence = context.knowledgeEvidence ?? [];
  const evidenceIds = new Set(evidence.map((item) => item.citationId));
  const knowledgeIds = [...new Set(parsed.referencedKnowledgeIds ?? [])];
  if (knowledgeIds.some((id) => !evidenceIds.has(id) || allowed.has(id))) throw new Error("Advisor reply referenced unknown knowledge evidence.");
  const orderedKnowledgeIds = evidence.map((item) => item.citationId).filter((id) => knowledgeIds.includes(id));
  let nextAction = parsed.nextAction;
  if (nextAction === "compare_selected" && context.selectedProductIds.length < 2) nextAction = "none";
  const suggestedQuery = nextAction === "new_search" ? parsed.suggestedQuery : null;
  return { answer: parsed.answer, referencedProductIds: orderedIds, referencedKnowledgeIds: orderedKnowledgeIds, nextAction, suggestedQuery };
}
