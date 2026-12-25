import { ProductOrchestrationError, ProductSourceOrchestrator, createConfiguredProductSources, toRecommendationSourceMetadata } from "../productSources";
import { deduplicateProducts } from "../productDeduplication";
import { normalizeProductBatch } from "../productNormalization";
import { env } from "../config/env";
import { rankProducts } from "../productRanking";
import { applyRequestRules } from "./applyRequestRules";
import type { ProductPipelineDependencies, ProductPipelineOptions, ProductPipelineRequest, ProductPipelineResult } from "./types";

const boundedLimit = (limit: number | undefined): number => Math.min(50, Math.max(0, Math.floor(limit ?? 20)));

export class ProductPipelineService {
  private readonly dependencies: ProductPipelineDependencies;
  constructor(dependencies?: Partial<ProductPipelineDependencies>) {
    const configured = createConfiguredProductSources();
    this.dependencies = {
      orchestrator: dependencies?.orchestrator ?? new ProductSourceOrchestrator(configured.sources, env.PRODUCT_SOURCE_TIMEOUT_MS, configured.warnings),
      normalizeBatch: dependencies?.normalizeBatch ?? normalizeProductBatch,
      deduplicate: dependencies?.deduplicate ?? deduplicateProducts,
      rank: dependencies?.rank ?? rankProducts
    };
  }
  async process(request: ProductPipelineRequest, options: ProductPipelineOptions = {}): Promise<ProductPipelineResult> {
    const started = Date.now(); const finalLimit = boundedLimit(request.limit); const candidateLimit = Math.min(finalLimit * 2, 30);
    const sourceOptions = { ...(options.signal ? { signal: options.signal } : {}), ...(options.timeoutMs !== undefined ? { timeoutMs: options.timeoutMs } : {}) };
    if (request.requirements.productTerms?.length === 0) {
      return { status: "success", records: [], slightlyOverRecords: [], sources: [], warnings: ["I couldn't tell which product you're looking for, so nothing is recommended. Try naming it."], metrics: { candidateCount: 0, normalizedCount: 0, rejectedCount: 0, duplicateCount: 0, rankedCount: 0, finalCount: 0, durationMs: Date.now() - started } };
    }
    const sourceResult = await this.dependencies.orchestrator.search({ ...request, limit: candidateLimit }, sourceOptions);
    if (options.signal?.aborted) throw new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product pipeline was cancelled.");
    const clock = () => (options.now ?? (() => new Date()))().toISOString();
    const normalizationWarnings: string[] = []; let candidateCount = 0; let normalizedCount = 0; let rejectedCount = 0; const normalized = [];
    const sourceProducts = sourceResult.sourceProducts ?? { [sourceResult.sources[0]?.name ?? "unknown"]: sourceResult.products };
    for (const summary of sourceResult.sources) {
      const candidates = sourceProducts[summary.name] ?? [];
      candidateCount += candidates.length;
      const normalizedResult = this.dependencies.normalizeBatch({ candidates, requirements: request.requirements }, { source: summary.name, clock });
      normalized.push(...normalizedResult.records); normalizedCount += normalizedResult.outputCount; rejectedCount += normalizedResult.rejectedCount; normalizationWarnings.push(...normalizedResult.warnings);
    }
    if (options.signal?.aborted) throw new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product pipeline was cancelled.");
    const deduplicated = this.dependencies.deduplicate(normalized);
    if (options.signal?.aborted) throw new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product pipeline was cancelled.");
    const sourceSummaryWarnings = sourceResult.sources.flatMap((source) => source.warnings);
    let ranked;
    try {
      ranked = this.dependencies.rank(deduplicated.records, request.requirements, request.query);
    } catch {
      return { status: "failed", records: [], slightlyOverRecords: [], sources: sourceResult.sources.map(toRecommendationSourceMetadata), warnings: [...new Set([...sourceResult.warnings, ...normalizationWarnings, ...deduplicated.warnings, "Deterministic product ranking failed."])], metrics: { candidateCount, normalizedCount, rejectedCount, duplicateCount: deduplicated.duplicateCount, rankedCount: 0, finalCount: 0, durationMs: Date.now() - started } };
    }
    if (options.signal?.aborted) throw new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product pipeline was cancelled.");
    const allowed = applyRequestRules(ranked.records, request.requirements);
    const warnings = [...allowed.warnings, ...(ranked.notes ?? []), ...sourceResult.warnings, ...sourceSummaryWarnings, ...normalizationWarnings, ...deduplicated.warnings, ...ranked.warnings];
    const number = (list: typeof allowed.records) => list.slice(0, finalLimit).map((record, index) => ({ ...record, ranking: { ...record.ranking, position: index + 1 } }));
    const records = number(allowed.records);
    const slightlyOverRecords = number(allowed.slightlyOver);
    const closeRecords = number(allowed.close).slice(0, 6);
    const sources = sourceResult.sources.map(toRecommendationSourceMetadata);
    const hasSourceFailure = sourceResult.sources.some((source) => source.status === "failed" || source.status === "partial");
    const allFailed = sourceResult.sources.length > 0 && sourceResult.sources.every((source) => source.status === "failed");
    const materialRankingWarnings = ranked.warnings.filter((warning) => !warning.includes("generic scoring was used"));
    const incomplete = hasSourceFailure || rejectedCount > 0 || deduplicated.warnings.length > 0 || materialRankingWarnings.length > 0;
    const status = allFailed || (records.length === 0 && normalized.length === 0 && sourceResult.status === "failed") ? "failed" : incomplete && records.length > 0 ? "partial" : "success";
    return { status, records, slightlyOverRecords, closeRecords, sources, warnings: [...new Set(warnings)], metrics: { candidateCount, normalizedCount, rejectedCount, duplicateCount: deduplicated.duplicateCount, rankedCount: ranked.records.length, finalCount: records.length, durationMs: Date.now() - started } };
  }
}

export const productPipelineService = new ProductPipelineService();
