import express from "express";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import type { AdvisorHistoryMessage, AdvisorRequest, Product } from "@buywise/contracts";
import { createAdvisorRouter } from "./advisor";
import type { ConversationalAdvisorServiceResult } from "../conversationalAdvisor/types";
import type { AdvisorSessionRecord, AdvisorSessionStore } from "../advisorMemory";
import { AdvisorMemoryError, NoAdvisorSessionStore } from "../advisorMemory";
import { ConversationalAdvisorService } from "../conversationalAdvisor/conversationalAdvisorService";
import { MockAdvisorProvider } from "../conversationalAdvisor/providers/mockAdvisorProvider";
import { BuyingKnowledgeService } from "../buyingKnowledge/buyingKnowledgeService";
import { createAdvisorKnowledgeRetriever } from "../conversationalAdvisor/retrieveAdvisorKnowledge";

const product = (id: string): Product => ({ id, canonicalKey: id, title: `Laptop ${id}`, brand: null, model: null, category: "laptop", source: "mock", merchant: "Sample", seller: null, price: id === "one" ? 50000 : null, originalPrice: null, currency: "INR", rating: 4, reviewCount: 10, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: {}, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.8 });
const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };
const body = { originalQuery: "laptop under 70000", requirements, products: [product("one"), product("two")], selectedProductIds: ["one"], recommendationExplanation: null, comparison: null, history: [{ role: "user", content: "Initial request" }], message: "Which one is cheaper?" } satisfies AdvisorRequest;
const record = (sessionId: string, history: AdvisorHistoryMessage[] = body.history): AdvisorSessionRecord => ({ version: 1, sessionId, contextFingerprint: "a".repeat(64), history, createdAt: "2026-08-03T00:00:00.000Z", updatedAt: "2026-08-03T00:00:00.000Z" });
function fakeStore(overrides: Partial<AdvisorSessionStore> = {}): AdvisorSessionStore & { created: AdvisorSessionRecord[]; appended: unknown[]; cleared: string[] } {
  const state = { created: [] as AdvisorSessionRecord[], appended: [] as unknown[], cleared: [] as string[] };
  return { ...state, createSession: vi.fn(async (fingerprint: string, history = []) => { const created = record("11111111-1111-4111-8111-111111111111", history); created.contextFingerprint = fingerprint; state.created.push(created); return created; }), loadSession: vi.fn(async () => null), appendTurn: vi.fn(async (input) => { state.appended.push(input); return record(input.sessionId); }), clearSession: vi.fn(async (sessionId: string) => { state.cleared.push(sessionId); }), ...overrides, created: state.created, appended: state.appended, cleared: state.cleared };
}

describe("advisor route", () => {
  it("validates input, invokes the advisor once, and returns grounded output", async () => {
    const service = { answer: vi.fn(async () => ({ reply: { answer: "Laptop one is cheaper.", referencedProductIds: ["one"], nextAction: "none", suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 2 } satisfies ConversationalAdvisorServiceResult) ) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, () => new Date(), new NoAdvisorSessionStore()));
    const response = await request(app).post("/api/advisor").send(body);
    expect(response.status).toBe(200); expect(service.answer).toHaveBeenCalledTimes(1); expect(service.answer).toHaveBeenCalledWith(expect.anything(), body.message, expect.anything()); expect(response.body.reply.referencedProductIds).toEqual(["one"]);
  });
  it("grounds internal knowledge references and omits them from the public response", async () => {
    const knowledgeId = "kch_aaaaaaaaaaaaaaaaaaaaaaaa";
    const service = { answer: vi.fn(async (context) => ({ reply: { answer: "General guidance.", referencedProductIds: [], referencedKnowledgeIds: [knowledgeId], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const retriever = vi.fn(async () => ({ evidence: [{ citationId: knowledgeId, chunkId: knowledgeId, corpusId: "buywise", corpusVersion: "1", documentId: "doc", documentVersion: "1", category: "laptop", title: "Guidance", sectionId: "s", heading: "Memory", content: "General memory guidance.", source: { type: "buywise_internal" as const, label: "BUYWISE", url: null } }], retrievalMode: "lexical" as const, warning: null }));
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, () => new Date(), new NoAdvisorSessionStore(), retriever));
    const response = await request(app).post("/api/advisor").send(body);
    expect(response.status).toBe(200); expect(response.body.reply).not.toHaveProperty("referencedKnowledgeIds"); expect(service.answer).toHaveBeenCalledTimes(1);
  });

  it("returns fallback and null replies as successful HTTP responses", async () => {
    const fallback = { answer: "Fallback answer.", referencedProductIds: [], nextAction: "none", suggestedQuery: null };
    const service = { answer: vi.fn().mockResolvedValue({ reply: fallback, provider: "mock", fallbackUsed: true, warning: "Local response used.", durationMs: 1 }) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, () => new Date(), new NoAdvisorSessionStore()));
    const response = await request(app).post("/api/advisor").send(body);
    expect(response.status).toBe(200); expect(response.body.warning).toBe("Local response used.");
    service.answer.mockResolvedValueOnce({ reply: null, provider: "mock", fallbackUsed: true, warning: "Unavailable.", durationMs: 1 });
    const empty = await request(app).post("/api/advisor").send(body);
    expect(empty.status).toBe(200); expect(empty.body.reply).toBeNull();
  });

  it("returns structured errors for invalid input and executor failure", async () => {
    const service = { answer: vi.fn().mockRejectedValue(new Error("internal")) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, () => new Date(), new NoAdvisorSessionStore()));
    const invalid = await request(app).post("/api/advisor").send({ ...body, selectedProductIds: ["missing"] });
    expect(invalid.status).toBe(400); expect(invalid.body.error.details).toBeNull();
    const failed = await request(app).post("/api/advisor").send(body);
    expect(failed.status).toBe(500); expect(failed.body.error.details).toBeNull();
  });

  it("loads stored history, returns the session, and appends one turn", async () => {
    const sessionId = "22222222-2222-4222-8222-222222222222";
    const store = fakeStore({ loadSession: vi.fn(async () => record(sessionId, [{ role: "assistant", content: "Stored context" }])) });
    const service = { answer: vi.fn(async (context) => ({ reply: { answer: context.history[0]?.content ?? "missing", referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
    const response = await request(app).post("/api/advisor").send({ ...body, sessionId, history: [{ role: "user", content: "Submitted stale history" }] });
    expect(response.status).toBe(200); expect(response.body.sessionId).toBe(sessionId); expect(service.answer.mock.calls[0]?.[0].history[0].content).toBe("Stored context"); expect(store.appended).toHaveLength(1);
  });
  it("creates and seeds a new session when memory is enabled", async () => {
    const store = fakeStore(); const service = { answer: vi.fn(async () => ({ reply: { answer: "Saved", referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
    const response = await request(app).post("/api/advisor").send(body);
    expect(response.status).toBe(200); expect(response.body.sessionId).toBe("11111111-1111-4111-8111-111111111111"); expect(store.created[0]?.history).toEqual(body.history); expect(store.appended).toHaveLength(1);
  });
  it("resets history and creates a fresh session", async () => {
    const oldId = "33333333-3333-4333-8333-333333333333"; const store = fakeStore(); const service = { answer: vi.fn(async (context) => ({ reply: { answer: String(context.history.length), referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
    const response = await request(app).post("/api/advisor").send({ ...body, sessionId: oldId, resetSession: true, history: [{ role: "assistant", content: "Should be ignored" }] });
    expect(response.status).toBe(200); expect(store.cleared).toEqual([oldId]); expect(service.answer.mock.calls[0]?.[0].history).toEqual([]); expect(response.body.sessionId).toBe("11111111-1111-4111-8111-111111111111");
  });
  it("falls back statelessly when memory load fails", async () => {
    const store = fakeStore({ loadSession: vi.fn(async () => { throw new AdvisorMemoryError("ADVISOR_MEMORY_UNAVAILABLE"); }) }); const service = { answer: vi.fn(async (context) => ({ reply: { answer: String(context.history.length), referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
    const response = await request(app).post("/api/advisor").send({ ...body, sessionId: "44444444-4444-4444-8444-444444444444" });
    expect(response.status).toBe(200); expect(response.body.sessionId).toBeNull(); expect(response.body.warning).toContain("Session memory is temporarily unavailable"); expect(service.answer.mock.calls[0]?.[0].history).toEqual(body.history);
  });
  it("tracks successful session creation and append separately", async () => {
    const store = fakeStore(); const service = { answer: vi.fn(async () => ({ reply: { answer: "Saved", referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const info = vi.spyOn(console, "info").mockImplementation(() => undefined);
    try {
      const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
      const response = await request(app).post("/api/advisor").send({ ...body, history: [] });
      expect(response.status).toBe(200); expect(response.body.sessionId).not.toBeNull();
      const metadata = info.mock.calls.at(-1)?.[1] as Record<string, unknown>;
      expect(metadata).toMatchObject({ sessionCreateAttempted: true, sessionCreateSucceeded: true, sessionAppendAttempted: true, sessionAppendSucceeded: true, memoryFallbackUsed: false });
    } finally { info.mockRestore(); }
  });
  it("clears a newly created session when append fails", async () => {
    const store = fakeStore({ appendTurn: vi.fn(async () => { throw new AdvisorMemoryError("ADVISOR_MEMORY_UNAVAILABLE"); }) }); const service = { answer: vi.fn(async () => ({ reply: { answer: "Saved", referencedProductIds: [], nextAction: "none" as const, suggestedQuery: null }, provider: "mock", fallbackUsed: false, warning: null, durationMs: 1 })) };
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, store));
    const response = await request(app).post("/api/advisor").send({ ...body, history: [] });
    expect(response.status).toBe(200); expect(response.body.reply).not.toBeNull(); expect(response.body.sessionId).toBeNull(); expect(response.body.warning).toContain("could not be saved"); expect(store.cleared).toHaveLength(1);
  });
  it("exposes only referenced citations for memory and battery questions", async () => {
    const service = new ConversationalAdvisorService(new MockAdvisorProvider());
    const retriever = createAdvisorKnowledgeRetriever(new BuyingKnowledgeService({ retrievalMode: "lexical" }));
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, new NoAdvisorSessionStore(), retriever));
    const memory = await request(app).post("/api/advisor").send({ ...body, message: "Is 16 GB memory enough for coding and college?" });
    const battery = await request(app).post("/api/advisor").send({ ...body, message: "What should I check for battery life and portability?" });
    const cheaper = await request(app).post("/api/advisor").send({ ...body, message: "Which one is cheaper?" });
    expect(memory.status).toBe(200); expect(memory.body.citations.length).toBeGreaterThan(0); expect(memory.body.reply).not.toHaveProperty("referencedKnowledgeIds");
    expect(battery.status).toBe(200); expect(battery.body.citations.length).toBeGreaterThan(0); expect(cheaper.body.citations).toEqual([]);
  });
  it("returns citations for the frontend-shaped memory request with real retrieval", async () => {
    const events: import("./advisor").AdvisorKnowledgeLifecycleEvent[] = [];
    const service = new ConversationalAdvisorService(new MockAdvisorProvider());
    const retriever = createAdvisorKnowledgeRetriever(new BuyingKnowledgeService({ retrievalMode: "lexical" }));
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, new NoAdvisorSessionStore(), retriever, (event) => events.push(event)));
    const response = await request(app).post("/api/advisor").send({ ...body, originalQuery: "Best laptop under 70000 for coding and college", requirements: { ...requirements, intendedUses: ["coding", "college"] }, history: [], message: "Is 16 GB memory enough for coding and college?" });
    expect(response.status).toBe(200); expect(response.body.warning).toBeNull(); expect(response.body.citations.length).toBeGreaterThan(0); expect(events.at(-1)).toMatchObject({ retrievalAttempted: true, hitCount: expect.any(Number), evidenceCount: expect.any(Number), referencedKnowledgeCount: expect.any(Number), citationCount: expect.any(Number), citationMappingSucceeded: true });
    expect(events.at(-1)!.hitCount).toBeGreaterThan(0); expect(events.at(-1)!.referencedKnowledgeCount).toBeGreaterThan(0); expect(events.at(-1)!.citationCount).toBeGreaterThan(0);
  });
  it("skips citations for unrelated categories", async () => {
    const service = new ConversationalAdvisorService(new MockAdvisorProvider());
    const retriever = createAdvisorKnowledgeRetriever(new BuyingKnowledgeService({ retrievalMode: "lexical" }));
    const app = express().use(express.json()).use("/api/advisor", createAdvisorRouter(service, undefined, new NoAdvisorSessionStore(), retriever));
    const unrelated = { ...body, originalQuery: "Best camera", requirements: { ...body.requirements, category: "camera" }, products: body.products.map((item) => ({ ...item, category: "camera" })), message: "What should I check?" };
    const response = await request(app).post("/api/advisor").send(unrelated);
    expect(response.status).toBe(200); expect(response.body.citations).toEqual([]); expect(response.body.warning).toBeNull();
  });
});
