import { describe, expect, it, vi } from "vitest";
import { ProductSchema } from "@buywise/contracts";
import { ProductPipelineService } from "./productPipelineService";
import { deduplicateProducts } from "../productDeduplication";
import { normalizeProductBatch } from "../productNormalization";
import type { ProductCandidate } from "../productSources";

const requirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] };
const candidate = (id: string, url = `https://example.com/${id}`): ProductCandidate => ({ sourceId: id, title: `Sample ${id}`, merchant: "Amazon", price: 60000, originalPrice: null, currency: "INR", rating: 4, reviewCount: 10, merchantUrl: url, productPageUrl: url, imageUrl: null, delivery: null, snippet: null });
const make = (sourceProducts: Record<string, ProductCandidate[]>, statuses: Array<{ name: string; status: "success" | "partial" | "failed"; productCount: number; warnings: string[] }> = Object.keys(sourceProducts).map((name) => ({ name, status: "success" as const, productCount: sourceProducts[name]?.length ?? 0, warnings: [] }))) => ({ search: vi.fn().mockResolvedValue({ status: statuses.some((item) => item.status !== "success") ? "partial" : "success", products: Object.values(sourceProducts).flat(), sourceProducts, sources: statuses.map((item) => ({ ...item, durationMs: 1 })), warnings: ["source warning", "source warning"], durationMs: 1 }) });

describe("ProductPipelineService", () => {
  it("runs orchestration, normalization, deduplication, and returns valid canonical records", async () => {
    const orchestrator = make({ amazon: [candidate("a1"), candidate("a1")], flipkart: [candidate("f1", "https://flipkart.com/f1")] });
    const result = await new ProductPipelineService({ orchestrator, normalizeBatch: normalizeProductBatch, deduplicate: deduplicateProducts }).process({ query: "laptop", requirements, limit: 5 }, { now: () => new Date("2026-01-01T00:00:00.000Z") });
    expect(orchestrator.search).toHaveBeenCalledWith(expect.objectContaining({ limit: 10 }), expect.anything());
    expect(result.records).toHaveLength(2); expect(result.records.every((record) => ProductSchema.safeParse(record.product).success)).toBe(true); expect(result.metrics).toMatchObject({ candidateCount: 3, normalizedCount: 3, duplicateCount: 1, finalCount: 2 }); expect(result.sources[0]).toMatchObject({ name: "amazon", productCount: 2 });
  });
  it("preserves partial failures and rejects malformed candidates without blocking valid ones", async () => {
    const orchestrator = make({ amazon: [candidate("a1"), { ...candidate("bad"), title: "" }], google_shopping: [] }, [{ name: "amazon", status: "partial", productCount: 2, warnings: ["one omitted"] }, { name: "google_shopping", status: "failed", productCount: 0, warnings: ["offline"] }]);
    const result = await new ProductPipelineService({ orchestrator, normalizeBatch: normalizeProductBatch, deduplicate: deduplicateProducts }).process({ query: "laptop", requirements, limit: 3 });
    expect(result.status).toBe("partial"); expect(result.records).toHaveLength(1); expect(result.warnings).toEqual(["source warning", "one omitted", "offline", expect.stringContaining("was omitted")]); expect(result.metrics.rejectedCount).toBe(1);
  });
  it("returns failed all-source failures and successful empty sources", async () => {
    const failed = make({ amazon: [] }, [{ name: "amazon", status: "failed", productCount: 0, warnings: ["offline"] }]);
    expect((await new ProductPipelineService({ orchestrator: failed }).process({ query: "laptop", requirements })).status).toBe("failed");
    const empty = make({ amazon: [] }); expect((await new ProductPipelineService({ orchestrator: empty }).process({ query: "laptop", requirements })).status).toBe("success");
  });
  it("applies final limit after deduplication and keeps order", async () => {
    const orchestrator = make({ amazon: [candidate("a1"), candidate("a2"), candidate("a3"), candidate("a4")] });
    const rank = (records: Parameters<typeof deduplicateProducts>[0]) => ({ records: [...records].reverse().map((record, index) => ({ ...record, ranking: { position: index + 1, score: 100 - index, breakdown: { relevance: 0, budgetFit: 0, useCaseFit: 0, priorityFit: 0, ratingQuality: 0, reviewConfidence: 0, specificationFit: 0, dataCompleteness: 0, valueScore: 0, penalties: 0, total: 100 - index }, matchedSignals: [], missingSignals: [] } })), warnings: [], inputCount: records.length, outputCount: records.length });
    const result = await new ProductPipelineService({ orchestrator, normalizeBatch: normalizeProductBatch, deduplicate: deduplicateProducts, rank }).process({ query: "laptop", requirements, limit: 2 });
    expect(result.records.map((record) => record.product.title)).toEqual(["Sample a4", "Sample a3"]); expect(result.records.map((record) => record.ranking.position)).toEqual([1, 2]); expect(result.metrics.rankedCount).toBe(4); expect(result.metrics.finalCount).toBe(2);
  });
  it("uses one timestamp, deduplicates warnings, does not mutate input, and stops after cancellation", async () => {
    const input = [candidate("a1")]; const before = JSON.stringify(input); const normalize = vi.fn(normalizeProductBatch); const orchestrator = make({ amazon: input }); const service = new ProductPipelineService({ orchestrator, normalizeBatch: normalize, deduplicate: deduplicateProducts });
    const result = await service.process({ query: "laptop", requirements }, { now: () => new Date("2026-01-01T00:00:00.000Z") }); expect(normalize).toHaveBeenCalledWith(expect.anything(), expect.objectContaining({ clock: expect.any(Function) })); expect(result.records[0]?.product.fetchedAt).toBe("2026-01-01T00:00:00.000Z"); expect(JSON.stringify(input)).toBe(before); expect(result.warnings).toEqual(["source warning"]);
    const controller = new AbortController(); controller.abort(); await expect(service.process({ query: "laptop", requirements }, { signal: controller.signal })).rejects.toMatchObject({ code: "PRODUCT_SOURCE_CANCELLED" });
  });
});
