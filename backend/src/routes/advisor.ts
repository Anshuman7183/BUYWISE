import { containsCatalogData } from "../productSources/catalogData";
import { MockAdvisorProvider } from "../conversationalAdvisor/providers/mockAdvisorProvider";
import express, { type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { AdvisorRequestSchema, AdvisorResponseSchema, ApiErrorSchema } from "@buywise/contracts";
import { buildAdvisorContextFromRequest } from "../conversationalAdvisor/buildAdvisorContextFromRequest";
import { createAdvisorProvider } from "../conversationalAdvisor/advisorProviderFactory";
import { ConversationalAdvisorService } from "../conversationalAdvisor/conversationalAdvisorService";
import type { ConversationalAdvisorServiceResult } from "../conversationalAdvisor/types";
import { classifyAdvisorMemoryError, createAdvisorSessionStore, NoAdvisorSessionStore, type AdvisorSessionStore } from "../advisorMemory";
import { buildAdvisorContextFingerprint } from "../advisorMemory/contextFingerprint";
import { BuyingKnowledgeService } from "../buyingKnowledge/buyingKnowledgeService";
import { createAdvisorKnowledgeRetriever, type AdvisorKnowledgeRetriever } from "../conversationalAdvisor/retrieveAdvisorKnowledge";
import { buildPublicAdvisorCitations } from "../conversationalAdvisor/buildPublicAdvisorCitations";

export type AdvisorExecutor = (request: ReturnType<typeof AdvisorRequestSchema.parse>, signal?: AbortSignal) => Promise<ConversationalAdvisorServiceResult>;
type AdvisorService = Pick<ConversationalAdvisorService, "answer">;
export type AdvisorKnowledgeLifecycleEvent = {
  retrievalAttempted: boolean;
  retrievalSkipped: boolean;
  retrievalMode: "lexical" | "hybrid" | "lexical_fallback" | null;
  hitCount: number;
  evidenceCount: number;
  referencedKnowledgeCount: number;
  citationCount: number;
  citationMappingSucceeded: boolean;
  fallbackUsed: boolean;
  failureCode: string | null;
};
type AdvisorKnowledgeObserver = (event: AdvisorKnowledgeLifecycleEvent) => void;
function sendError(res: Response, status: number, code: string, message: string, requestId: string) { res.status(status).json(ApiErrorSchema.parse({ error: { code, message, requestId, details: null } })); }
const unique = (values: string[]) => [...new Set(values)];
const safeWarnings = (...groups: Array<string | null | undefined>) => unique(groups.flatMap((value) => value ? [value.trim()] : []).filter(Boolean)).join(" ").slice(0, 240) || null;

export function createAdvisorRouter(service: AdvisorService = new ConversationalAdvisorService(createAdvisorProvider()), now: () => Date = () => new Date(), sessionStore: AdvisorSessionStore = createAdvisorSessionStore(), knowledgeRetriever: AdvisorKnowledgeRetriever = createAdvisorKnowledgeRetriever(new BuyingKnowledgeService()), knowledgeObserver?: AdvisorKnowledgeObserver) {
  const router = express.Router();
  const localService = new ConversationalAdvisorService(new MockAdvisorProvider());
  router.post("/", async (req: Request, res: Response) => {
    const requestId = randomUUID();
    const parsed = AdvisorRequestSchema.safeParse(req.body);
    if (!parsed.success) { console.error("[advisor] invalid request", { requestId, code: "INVALID_ADVISOR_REQUEST" }); sendError(res, 400, "INVALID_ADVISOR_REQUEST", "The advisor request is invalid.", requestId); return; }
    const request = parsed.data;
    const controller = new AbortController();
    const abort = () => controller.abort();
    req.once("aborted", abort);
    const memoryEnabled = !(sessionStore instanceof NoAdvisorSessionStore);
    let effectiveHistory = request.resetSession === true ? [] : request.history;
    let confirmedSessionId: string | null = null;
    let memoryWarning: string | null = null;
    let memoryUnavailable = false;
    let sessionLoaded = false;
    let sessionCreated = false;
    let memoryLoadAttempted = false;
    let memoryLoadSucceeded = false;
    let sessionCreateAttempted = false;
    let sessionCreateSucceeded = false;
    let sessionAppendAttempted = false;
    let sessionAppendSucceeded = false;
    let memoryFailureCode: string | null = null;
    let createdSessionId: string | null = null;
    let knowledgeWarning: string | null = null;
    let knowledgeRetrievalAttempted = false;
    let knowledgeRetrievalMode = "lexical";
    let knowledgeHitCount = 0;
    let knowledgeFallbackUsed = false;
    let knowledgeRetrievalDurationMs = 0;
    let citations: import("@buywise/contracts").AdvisorCitation[] = [];
    let citationMappingSucceeded = true;
    let knowledgeFailureCode: string | null = null;
    try {
      const contextFingerprint = buildAdvisorContextFingerprint({ originalQuery: request.originalQuery, requirements: request.requirements, products: request.products });
      if (memoryEnabled) {
        if (request.resetSession === true) {
          if (request.sessionId) { try { await sessionStore.clearSession(request.sessionId); } catch { memoryWarning = "Session memory is temporarily unavailable; this reply used the submitted history."; memoryUnavailable = true; } }
          effectiveHistory = [];
        } else if (request.sessionId) {
          try {
            memoryLoadAttempted = true;
            const loaded = await sessionStore.loadSession(request.sessionId, contextFingerprint);
            memoryLoadSucceeded = true;
            if (loaded) { effectiveHistory = loaded.history; confirmedSessionId = loaded.sessionId; sessionLoaded = true; }
            else { effectiveHistory = []; memoryWarning = "The previous advisor session expired or no longer matches these recommendations."; }
          } catch (error) {
            memoryFailureCode = classifyAdvisorMemoryError(error).code;
            memoryWarning = "Session memory is temporarily unavailable; this reply used the submitted history.";
            memoryUnavailable = true;
          }
        }
      }
      const retrievalStarted = Date.now();
      knowledgeRetrievalAttempted = true;
      let knowledge: Awaited<ReturnType<AdvisorKnowledgeRetriever>> = { evidence: [], retrievalMode: "lexical", warning: null };
      try {
        knowledge = await knowledgeRetriever({ originalQuery: request.originalQuery, requirements: request.requirements, products: containsCatalogData(request.products) ? [] : request.products, followUpQuestion: request.message }, { signal: controller.signal });
      } catch (error) {
        if (controller.signal.aborted || (error instanceof DOMException && error.name === "AbortError")) throw error;
        knowledgeFailureCode = "KNOWLEDGE_RETRIEVAL_FAILED";
        knowledge = { evidence: [], retrievalMode: "lexical_fallback", warning: "Buying guidance was temporarily unavailable; this reply is based on the supplied product information." };
      }
      knowledgeWarning = knowledge.warning && knowledge.evidence.length === 0 ? knowledge.warning : null;
      knowledgeRetrievalMode = knowledge.retrievalMode;
      knowledgeHitCount = knowledge.evidence.length;
      knowledgeFallbackUsed = knowledge.retrievalMode === "lexical_fallback" || Boolean(knowledge.warning);
      knowledgeRetrievalDurationMs = Math.max(0, Date.now() - retrievalStarted);
      const context = buildAdvisorContextFromRequest(request, { history: effectiveHistory, knowledgeEvidence: knowledge.evidence });
      const result = await (containsCatalogData(request.products) ? localService : service).answer(context, request.message, { signal: controller.signal });
      if (controller.signal.aborted) return;
      let reply = result.reply;
      if (reply) {
        const ids = new Set(request.products.map((product) => product.id));
        if (reply.referencedProductIds.some((id) => !ids.has(id))) throw new Error("Advisor reply referenced an unknown product.");
        const ordered = request.products.map((product) => product.id).filter((id) => reply!.referencedProductIds.includes(id));
        const evidenceIds = new Set(context.knowledgeEvidence?.map((item) => item.citationId) ?? []);
        const knowledgeIds = unique(reply.referencedKnowledgeIds ?? []);
        if (knowledgeIds.some((id) => !evidenceIds.has(id) || ids.has(id))) throw new Error("Advisor reply referenced unknown knowledge evidence.");
        const orderedKnowledge = (context.knowledgeEvidence ?? []).map((item) => item.citationId).filter((id) => knowledgeIds.includes(id));
        reply = { ...reply, referencedProductIds: unique(ordered), referencedKnowledgeIds: orderedKnowledge, nextAction: reply.nextAction === "compare_selected" && request.selectedProductIds.length < 2 ? "none" : reply.nextAction, suggestedQuery: reply.nextAction === "new_search" ? reply.suggestedQuery : null };
        citations = buildPublicAdvisorCitations(context.knowledgeEvidence ?? [], reply.referencedKnowledgeIds ?? []);
        if (memoryEnabled && !memoryUnavailable) {
          try {
            if (!confirmedSessionId) {
              sessionCreateAttempted = true;
              const seeded = await sessionStore.createSession(contextFingerprint, effectiveHistory);
              confirmedSessionId = seeded.sessionId;
              createdSessionId = seeded.sessionId;
              sessionCreated = true;
              sessionCreateSucceeded = true;
            }
            sessionAppendAttempted = true;
            await sessionStore.appendTurn({ sessionId: confirmedSessionId, contextFingerprint, userMessage: request.message, assistantMessage: reply.answer });
            sessionAppendSucceeded = true;
          } catch (error) {
            memoryFailureCode = classifyAdvisorMemoryError(error).code;
            memoryWarning = "The reply was generated, but this conversation turn could not be saved.";
            if (createdSessionId && !sessionAppendSucceeded) {
              try { await sessionStore.clearSession(createdSessionId); } catch { /* best effort cleanup */ }
              confirmedSessionId = null;
            }
          }
        }
      }
      if (controller.signal.aborted) return;
      const response = AdvisorResponseSchema.parse({ reply: reply ? { answer: reply.answer, referencedProductIds: reply.referencedProductIds, nextAction: reply.nextAction, suggestedQuery: reply.suggestedQuery } : null, citations: reply ? citations : [], warning: safeWarnings(reply ? result.warning : "The shopping advisor is temporarily unavailable.", memoryWarning, knowledgeWarning), generatedAt: now().toISOString(), sessionId: memoryEnabled ? confirmedSessionId : null });
      knowledgeObserver?.({ retrievalAttempted: knowledgeRetrievalAttempted, retrievalSkipped: knowledgeRetrievalAttempted && knowledgeHitCount === 0 && knowledgeWarning === null, retrievalMode: knowledgeRetrievalMode as "lexical" | "hybrid" | "lexical_fallback", hitCount: knowledgeHitCount, evidenceCount: context.knowledgeEvidence?.length ?? 0, referencedKnowledgeCount: reply?.referencedKnowledgeIds?.length ?? 0, citationCount: citations.length, citationMappingSucceeded, fallbackUsed: knowledgeFallbackUsed, failureCode: knowledgeFailureCode });
      console.info("[advisor] completed", { requestId, productCount: request.products.length, selectedProductCount: request.selectedProductIds.length, historyMessageCount: effectiveHistory.length, provider: result.provider, fallbackUsed: result.fallbackUsed, replyGenerated: Boolean(reply), nextAction: reply?.nextAction ?? "none", durationMs: result.durationMs, sessionSupplied: Boolean(request.sessionId), sessionLoaded, sessionCreated, sessionReset: request.resetSession === true, memoryFallbackUsed: Boolean(memoryWarning), memoryLoadAttempted, memoryLoadSucceeded, sessionCreateAttempted, sessionCreateSucceeded, sessionAppendAttempted, sessionAppendSucceeded, memoryFailureCode, knowledgeRetrievalAttempted, knowledgeRetrievalMode, knowledgeHitCount, knowledgeFallbackUsed, referencedKnowledgeCount: reply?.referencedKnowledgeIds?.length ?? 0, knowledgeRetrievalDurationMs, citationCount: citations.length, citationMappingSucceeded });
      res.json(response);
    } catch {
      if (controller.signal.aborted) return;
      console.error("[advisor] failure", { requestId, code: "ADVISOR_FAILED" });
      sendError(res, 500, "ADVISOR_FAILED", "Unable to answer the advisor request.", requestId);
    } finally { req.removeListener("aborted", abort); }
  });
  return router;
}
export default createAdvisorRouter();
