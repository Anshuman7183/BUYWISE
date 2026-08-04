import axios, { type AxiosInstance } from "axios";
import { env } from "../../config/env";
import { ProductSourceError } from "../errors";
import { AmazonResponseSchema } from "../schemas/amazonResponse";
import { classifySerpApiFailure, warningForSerpApiFailure } from "../serpApiErrorClassifier";
import type { ProductCandidate, ProductSearchRequest, ProductSource, ProductSourceResult } from "../types";
import type { GoogleShoppingTransport } from "./googleShoppingSource";

const validUrl = (value: string | null | undefined): string | null => {
  if (!value) return null;
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:" ? value : null; } catch { return null; }
};
const defaultTransport = (client: AxiosInstance): GoogleShoppingTransport => ({
  async get(params, options) { const response = await client.get("https://serpapi.com/search.json", { params, ...(options?.signal ? { signal: options.signal } : {}) }); return response.data; }
});

export class AmazonProductSource implements ProductSource {
  readonly name = "amazon";
  private readonly transport: GoogleShoppingTransport;
  constructor(private readonly config: { apiKey?: string | undefined; timeoutMs?: number | undefined } = {}, transport?: GoogleShoppingTransport) {
    this.transport = transport ?? defaultTransport(axios.create({ timeout: config.timeoutMs ?? env.SERPAPI_TIMEOUT_MS }));
  }
  async search(request: ProductSearchRequest, options: { signal?: AbortSignal } = {}): Promise<ProductSourceResult> {
    const started = Date.now();
    if (!this.config.apiKey?.trim()) return { source: this.name, status: "failed", products: [], warnings: [warningForSerpApiFailure("SERPAPI_KEY_NOT_CONFIGURED", "Amazon")], durationMs: Date.now() - started };
    if (options.signal?.aborted) return { source: this.name, status: "failed", products: [], warnings: ["Amazon request was cancelled."], durationMs: Date.now() - started };
    try {
      const raw = await this.transport.get({ engine: "amazon", amazon_domain: "amazon.in", k: request.query, api_key: this.config.apiKey, num: String(request.limit ?? 10) }, options);
      const response = AmazonResponseSchema.safeParse(raw);
      if (!response.success) throw new ProductSourceError("SOURCE_INVALID_RESPONSE", this.name, "Amazon returned an unusable response.", response.error);
      if (response.data.error || response.data.search_metadata?.status?.toLowerCase() === "error") {
        const code = classifySerpApiFailure({ providerError: response.data.error, metadataStatus: response.data.search_metadata?.status });
        return { source: this.name, status: "failed", products: [], warnings: [warningForSerpApiFailure(code, "Amazon")], durationMs: Date.now() - started };
      }
      const warnings: string[] = [];
      const products: ProductCandidate[] = [];
      for (const item of response.data.organic_results ?? response.data.search_results ?? []) {
        if (!item.title?.trim()) { warnings.push("An Amazon result without a title was omitted."); continue; }
        const oldPrice = typeof item.extracted_old_price === "number" ? item.extracted_old_price : typeof item.extracted_original_price === "number" ? item.extracted_original_price : null;
        const product: ProductCandidate = {
          sourceId: item.asin?.trim() || null, title: item.title.trim(), merchant: "Amazon",
          price: typeof item.extracted_price === "number" && item.extracted_price >= 0 ? item.extracted_price : null,
          originalPrice: oldPrice !== null && oldPrice >= 0 ? oldPrice : null,
          currency: null,
          rating: typeof item.rating === "number" && item.rating >= 0 && item.rating <= 5 ? item.rating : null,
          reviewCount: typeof item.reviews === "number" && Number.isInteger(item.reviews) && item.reviews >= 0 ? item.reviews : null,
          merchantUrl: validUrl(item.link_clean ?? item.link), productPageUrl: validUrl(item.link_clean ?? item.link), imageUrl: validUrl(item.thumbnail),
          delivery: Array.isArray(item.delivery) ? item.delivery.map((value) => value.trim()).filter(Boolean).join(" · ") || null : item.delivery?.trim() || null,
          availability: item.availability?.trim() || item.stock?.trim() || null,
          snippet: item.snippet?.trim() || null
        };
        if ((item.link_clean ?? item.link) && !product.productPageUrl || item.thumbnail && !product.imageUrl) warnings.push("Some optional Amazon fields were invalid and omitted.");
        products.push(product);
      }
      return { source: this.name, status: warnings.length ? "partial" : "success", products: products.slice(0, Math.max(0, request.limit ?? 10)), warnings: [...new Set(warnings)], durationMs: Date.now() - started };
    } catch (error) {
      if (error instanceof ProductSourceError) return { source: this.name, status: "failed", products: [], warnings: [warningForSerpApiFailure("SERPAPI_INVALID_RESPONSE", "Amazon")], durationMs: Date.now() - started };
      const code = options.signal?.aborted ? "SERPAPI_CANCELLED" : classifySerpApiFailure({ error });
      return { source: this.name, status: "failed", products: [], warnings: [warningForSerpApiFailure(code, "Amazon")], durationMs: Date.now() - started };
    }
  }
}
