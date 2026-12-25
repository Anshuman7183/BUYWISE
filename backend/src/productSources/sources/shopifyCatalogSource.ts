/**
 * Shopify Global Catalog: https://shopify.dev/docs/agents/catalog/global-catalog
 *
 * Usage rules this file follows: price and availability are cached for at most
 * 10 minutes and only in memory; nothing is written to disk; product URLs are
 * passed on exactly as received.
 */
import axios from "axios";
import { ShopifyCatalogResponseSchema, ShopifyProductSchema, type ShopifyProduct } from "../schemas/shopifyCatalogResponse";
import { wantsUsedGoods } from "../../productPipeline/productMatch";
import { SLIGHTLY_OVER_RATIO } from "../../productPipeline/applyRequestRules";
import type { ProductCandidate, ProductSearchRequest, ProductSource, ProductSourceResult } from "../types";

export const SHOPIFY_CATALOG_URL = "https://catalog.shopify.com/api/ucp/mcp";
export const SHOPIFY_CACHE_MS = 10 * 60 * 1000;
const MAX_CACHE_ENTRIES = 100;
const PAGE_SIZE = 10; // larger limits are clamped to this without a key
const MAX_PAGES = 2;

export type ShopifyHttpResponse = { status: number; data: unknown; retryAfter?: string | undefined };
export interface ShopifyTransport {
  post(body: Record<string, unknown>, options: { signal?: AbortSignal; token?: string }): Promise<ShopifyHttpResponse>;
  signIn?(body: Record<string, string>, options: { signal?: AbortSignal }): Promise<ShopifyHttpResponse>;
}
const SHOPIFY_TOKEN_URL = "https://api.shopify.com/auth/access_token";
const TOKEN_MS = 55 * 60 * 1000; // Shopify's tokens last 60 minutes

const defaultTransport = (timeoutMs: number): ShopifyTransport => ({
  async post(body, options) {
    const response = await axios.post(SHOPIFY_CATALOG_URL, body, { timeout: timeoutMs, validateStatus: () => true, ...(options.token ? { headers: { Authorization: `Bearer ${options.token}` } } : {}), ...(options.signal ? { signal: options.signal } : {}) });
    const retryAfter = response.headers["retry-after"];
    return { status: response.status, data: response.data, retryAfter: typeof retryAfter === "string" ? retryAfter : undefined };
  },
  async signIn(body, options) {
    const response = await axios.post(SHOPIFY_TOKEN_URL, body, { timeout: timeoutMs, validateStatus: () => true, ...(options.signal ? { signal: options.signal } : {}) });
    return { status: response.status, data: response.data };
  }
});

const httpUrl = (value: string | null | undefined): string | null => (value && /^https?:\/\//i.test(value) ? value : null);

function toCandidate(product: ShopifyProduct, checkedAt: string): ProductCandidate | null {
  // The cheapest available offer priced in rupees. Other currencies are not converted.
  const offers = (product.variants ?? [])
    .filter((variant) => variant.availability?.available !== false && variant.price?.currency === "INR" && httpUrl(variant.url))
    .sort((a, b) => a.price!.amount - b.price!.amount);
  const offer = offers[0];
  const seller = offer?.seller?.name?.trim() || offer?.seller?.domain?.trim();
  if (!offer || !seller) return null;
  const rating = product.rating && product.rating.count > 0 && product.rating.scale_max === 5 ? product.rating : null;
  return {
    sourceId: offer.id,
    title: product.title,
    merchant: seller,
    price: offer.price!.amount / 100,
    originalPrice: offer.list_price?.currency === "INR" ? offer.list_price.amount / 100 : null,
    currency: "INR",
    rating: rating?.value ?? null,
    reviewCount: rating?.count ?? null,
    merchantUrl: offer.url!,
    productPageUrl: offer.url!,
    imageUrl: httpUrl(product.media?.find((item) => item.type === "image")?.url),
    delivery: null,
    availability: offer.availability?.available ? "In stock" : null,
    snippet: product.metadata?.top_features?.slice(0, 3).join(" · ") || null,
    checkedAt
  };
}

export class ShopifyCatalogSource implements ProductSource {
  readonly name = "shopify_catalog";
  private readonly cache = new Map<string, { at: number; products: ProductCandidate[] }>();
  private blockedUntil = 0;
  private token: { value: string; at: number } | null = null;
  private readonly transport: ShopifyTransport;

  constructor(private readonly config: { profileUrl?: string | undefined; timeoutMs?: number | undefined; clientId?: string | undefined; clientSecret?: string | undefined; requireSignIn?: boolean | undefined } = {}, transport?: ShopifyTransport, private readonly now: () => number = Date.now) {
    this.transport = transport ?? defaultTransport(config.timeoutMs ?? 12000);
  }

  /** null means "search without signing in"; a failed or missing sign-in throws. */
  private async accessToken(signal?: AbortSignal): Promise<string | null> {
    const { clientId, clientSecret, requireSignIn } = this.config;
    if (!clientId && !clientSecret && !requireSignIn) return null;
    if (this.token && this.now() - this.token.at < TOKEN_MS) return this.token.value;
    if (!clientId || !clientSecret || !this.transport.signIn) throw new Error("sign-in not set up");
    const response = await this.transport.signIn({ client_id: clientId, client_secret: clientSecret, grant_type: "client_credentials" }, signal ? { signal } : {});
    const value = (response.data as { access_token?: unknown } | null)?.access_token;
    if (response.status >= 400 || typeof value !== "string" || !value) throw new Error("sign-in rejected");
    this.token = { value, at: this.now() };
    return value;
  }

  async search(request: ProductSearchRequest, options: { signal?: AbortSignal } = {}): Promise<ProductSourceResult> {
    const started = this.now();
    const done = (status: ProductSourceResult["status"], products: ProductCandidate[], warnings: string[] = []): ProductSourceResult =>
      ({ source: this.name, status, products, warnings, durationMs: this.now() - started });

    if (!this.config.profileUrl) return done("failed", [], ["Shopify Catalog is not set up: SHOPIFY_AGENT_PROFILE_URL is missing."]);
    const { productTerms, constraints, budget } = request.requirements;
    if (productTerms?.length === 0) return done("success", [], ["I couldn't tell which product you're looking for, so nothing was searched."]);
    const query = productTerms?.length ? [productTerms[0], ...constraints.filter((text) => !/\b(under|below|above|over|within|upto|budget|more than|less than)\b|₹/i.test(text)).slice(0, 2)].join(" ") : request.query;

    // The docs say the price filter is in USD, but the live API accepts paise with an INR context
    // and converts it. It only narrows the search: the budget is checked again on each INR price.
    const price = budget.max === null ? {} : { price: { max: Math.round(budget.max * (1 + SLIGHTLY_OVER_RATIO) * 100) } };
    const catalog = {
      query,
      context: { address_country: "IN", currency: "INR", language: "en", intent: request.query },
      filters: { ships_to: { country: "IN" }, available: true, ...(wantsUsedGoods(constraints) ? {} : { condition: ["new"] }), ...price },
      pagination: { limit: PAGE_SIZE }
    };
    const key = JSON.stringify({ ...catalog, budget });
    for (const [cached, entry] of this.cache) if (started - entry.at >= SHOPIFY_CACHE_MS) this.cache.delete(cached);
    const hit = this.cache.get(key);
    if (hit) return done("success", hit.products);

    const limited = () => done("failed", [], [`Shopify Catalog's request limit was reached. Try again in ${Math.ceil((this.blockedUntil - this.now()) / 1000)} seconds.`]);
    if (started < this.blockedUntil) return limited();

    let token: string | null;
    try {
      token = await this.accessToken(options.signal);
    } catch {
      return done("failed", [], ["Shopify Catalog sign-in failed, so no products can be shown right now."]);
    }

    try {
      const items: unknown[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < MAX_PAGES; page += 1) {
        const response = await this.transport.post(
          { jsonrpc: "2.0", id: page + 1, method: "tools/call", params: { name: "search_catalog", arguments: { meta: { "ucp-agent": { profile: this.config.profileUrl } }, catalog: cursor ? { ...catalog, pagination: { limit: PAGE_SIZE, cursor } } : catalog } } },
          token ? { ...options, token } : options
        );
        if (response.status === 401) this.token = null;
        if (response.status === 429) {
          const seconds = Number(response.retryAfter);
          this.blockedUntil = this.now() + (Number.isFinite(seconds) && seconds > 0 ? seconds : 30) * 1000;
          if (items.length) break;
          return limited();
        }
        const parsed = ShopifyCatalogResponseSchema.safeParse(response.data);
        if (response.status >= 400 || !parsed.success || parsed.data.error || !parsed.data.result) {
          if (items.length) break;
          return done("failed", [], ["Shopify Catalog could not answer this search."]);
        }
        const { products: found, pagination } = parsed.data.result.structuredContent;
        items.push(...found);
        cursor = pagination?.has_next_page ? pagination.cursor ?? undefined : undefined;
        if (!cursor) break;
      }

      const checkedAt = new Date(this.now()).toISOString();
      const products = items.flatMap((item) => {
        const product = ShopifyProductSchema.safeParse(item);
        const candidate = product.success ? toCandidate(product.data, checkedAt) : null;
        return candidate ? [candidate] : [];
      });
      if (this.cache.size >= MAX_CACHE_ENTRIES) this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key, { at: started, products });
      return done("success", products, products.length ? [] : ["Shopify Catalog returned no products for this search."]);
    } catch {
      return done("failed", [], [options.signal?.aborted ? "The Shopify Catalog search was cancelled." : "Shopify Catalog is slow or unreachable right now."]);
    }
  }
}
