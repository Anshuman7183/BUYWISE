import type { ProductCandidate, ProductSearchRequest, ProductSource } from "./types";

export type SourceExecutionSummary = { name: string; status: "success" | "partial" | "failed"; productCount: number; warnings: string[]; durationMs: number };
export type MultiSourceProductResult = { status: "success" | "partial" | "failed"; products: ProductCandidate[]; sourceProducts?: Record<string, ProductCandidate[]>; sources: SourceExecutionSummary[]; warnings: string[]; durationMs: number };

export class ProductOrchestrationError extends Error {
  constructor(readonly code: "PRODUCT_SOURCE_TIMEOUT" | "PRODUCT_SOURCE_CANCELLED", message: string) { super(message); this.name = "ProductOrchestrationError"; }
}

export class ProductSourceOrchestrator {
  constructor(private readonly sources: ProductSource[], private readonly defaultTimeoutMs = 15000, private readonly configurationWarnings: string[] = []) {}

  async search(request: ProductSearchRequest, options: { signal?: AbortSignal; timeoutMs?: number } = {}): Promise<MultiSourceProductResult> {
    const started = Date.now();
    const finalLimit = Math.max(0, Math.floor(request.limit ?? 20));
    const perSourceLimit = finalLimit === 0 ? 0 : Math.min(finalLimit, 10);
    const controller = new AbortController();
    const abortFromCaller = () => controller.abort();
    if (options.signal?.aborted) throw new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product source search was cancelled.");
    options.signal?.addEventListener("abort", abortFromCaller, { once: true });
    const timeoutMs = options.timeoutMs ?? this.defaultTimeoutMs;
    const work = Promise.allSettled(this.sources.map((source) => source.search({ ...request, limit: perSourceLimit }, { signal: controller.signal })));
    const cancellation = new Promise<never>((_, reject) => {
      options.signal?.addEventListener("abort", () => reject(new ProductOrchestrationError("PRODUCT_SOURCE_CANCELLED", "Product source search was cancelled.")), { once: true });
    });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const settled = await Promise.race([work, cancellation, new Promise<never>((_, reject) => { timer = setTimeout(() => { controller.abort(); reject(new ProductOrchestrationError("PRODUCT_SOURCE_TIMEOUT", "Product source search timed out.")); }, timeoutMs); })]);
      const products: ProductCandidate[] = [];
      const sources: SourceExecutionSummary[] = [];
      const sourceProducts: Record<string, ProductCandidate[]> = {};
      const warnings = [...this.configurationWarnings];
      settled.forEach((entry, index) => {
        const name = this.sources[index]?.name ?? "unknown";
        if (entry.status === "fulfilled") {
          const result = entry.value;
          sources.push({ name, status: result.status, productCount: result.products.length, warnings: [...result.warnings], durationMs: result.durationMs });
          products.push(...result.products);
          sourceProducts[name] = [...result.products];
          warnings.push(...result.warnings);
        } else {
          sources.push({ name, status: "failed", productCount: 0, warnings: ["Product source failed."], durationMs: 0 });
          warnings.push(`${name}: Product source failed.`);
          sourceProducts[name] = [];
        }
      });
      const hasProducts = products.length > 0;
      const hasSuccess = sources.some((source) => source.status === "success" && source.productCount > 0);
      const hasIssue = sources.some((source) => source.status !== "success");
      const status = hasIssue ? (hasProducts || hasSuccess ? "partial" : "failed") : "success";
      return { status, products: products.slice(0, finalLimit), sourceProducts, sources, warnings: [...new Set(warnings)], durationMs: Date.now() - started };
    } finally {
      if (timer) clearTimeout(timer);
      options.signal?.removeEventListener("abort", abortFromCaller);
    }
  }
}
