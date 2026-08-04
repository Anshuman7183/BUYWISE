import { describe, expect, it, vi } from "vitest";
import { createAdvisorKnowledgeRetriever } from "./retrieveAdvisorKnowledge";
import { MockAdvisorProvider } from "./providers/mockAdvisorProvider";
import { BuyingKnowledgeService } from "../buyingKnowledge/buyingKnowledgeService";
import type { AdvisorKnowledgeEvidence } from "./advisorKnowledgeTypes";
import type { ConversationalAdvisorContext } from "./types";

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: ["coding"], priorities: ["battery"], constraints: [] };
const product = (id: string, category = "laptop") => ({ id, canonicalKey: id, title: `Laptop ${id}`, brand: null, model: null, category, source: "mock", merchant: "Merchant", seller: null, price: 50000, originalPrice: null, currency: "INR" as const, rating: 4, reviewCount: 10, availability: null, imageUrl: null, productUrl: `https://example.com/${id}`, specifications: {}, fetchedAt: "2026-08-03T00:00:00Z", dataCompleteness: 0.8 });
const evidence = (id: string, content: string): AdvisorKnowledgeEvidence => ({ citationId: id, chunkId: id, corpusId: "buywise", corpusVersion: "1.0.0", documentId: "doc", documentVersion: "1", category: "laptop", title: "Laptop guidance", sectionId: id, heading: "Guidance", content, source: { type: "buywise_internal", label: "BUYWISE", url: null } });

describe("advisor knowledge grounding", () => {
  it("skips clearly unrelated categories without invoking retrieval", async () => {
    const retrieve = vi.fn(); const retriever = createAdvisorKnowledgeRetriever({ retrieve });
    const result = await retriever({ originalQuery: "Best camera", requirements: { ...requirements, category: "camera" }, products: [product("c", "camera")], followUpQuestion: "What matters?" });
    expect(result).toEqual({ evidence: [], retrievalMode: "lexical", warning: null }); expect(retrieve).not.toHaveBeenCalled();
  });
  it("bounds evidence and preserves retrieval order", async () => {
    const hits = Array.from({ length: 6 }, (_, index) => { const id = `kch_${index.toString(16).padStart(24, "0")}`; return ({ chunk: { ...evidence(id, `Guidance ${index}`), chunkId: id }, score: 10 - index, matchedTerms: ["memory"] }); });
    const retriever = createAdvisorKnowledgeRetriever({ retrieve: vi.fn().mockResolvedValue({ query: "memory", hits, corpusId: "buywise", corpusVersion: "1", warning: null, durationMs: 1, retrievalMode: "lexical" }) });
    const result = await retriever({ originalQuery: "laptop coding", requirements, products: [product("a")], followUpQuestion: "Is memory enough?" });
    expect(result.evidence).toHaveLength(4); expect(result.evidence.map((item) => item.citationId)).toEqual(["kch_000000000000000000000000", "kch_000000000000000000000001", "kch_000000000000000000000002", "kch_000000000000000000000003"]);
  });
  it("grounds mock general guidance to supplied evidence only", async () => {
    const context = { originalQuery: "coding laptop", requirements, products: [], selectedProductIds: [], recommendationExplanation: null, comparison: null, history: [], knowledgeEvidence: [evidence("kch_memory", "Memory capacity and upgradeability affect multitasking.")] } as ConversationalAdvisorContext;
    const reply = await new MockAdvisorProvider().generateReply(context, "Is 16 GB memory enough for coding?");
    expect(reply.referencedKnowledgeIds).toEqual(["kch_memory"]); expect(reply.referencedProductIds).toEqual([]);
  });
  it("retrieves committed laptop guidance for memory and battery questions", async () => {
    const retriever = createAdvisorKnowledgeRetriever(new BuyingKnowledgeService({ retrievalMode: "lexical" }));
    const memory = await retriever({ originalQuery: "Best laptop for coding and college", requirements, products: [product("a")], followUpQuestion: "Is 16 GB memory enough for coding?" });
    const battery = await retriever({ originalQuery: "Best laptop for coding and college", requirements, products: [product("a")], followUpQuestion: "What should I check for battery life and portability?" });
    expect(memory.evidence.length).toBeGreaterThan(0); expect(battery.evidence.length).toBeGreaterThan(0);
  });
});
