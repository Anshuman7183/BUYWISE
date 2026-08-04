import { env, type ProductSourceProvider } from "../config/env";
import { GoogleShoppingSource, type GoogleShoppingTransport } from "./sources/googleShoppingSource";
import { MockProductSource } from "./sources/mockProductSource";
import { AmazonProductSource } from "./sources/amazonProductSource";
import type { ProductSource } from "./types";

export function createProductSource(provider: "mock" | "google_shopping" | "amazon" = env.PRODUCT_SOURCE_PROVIDER, overrides: { googleTransport?: GoogleShoppingTransport } = {}): ProductSource {
  if (provider === "google_shopping") return new GoogleShoppingSource({ apiKey: env.SERP_API_KEY, timeoutMs: env.SERPAPI_TIMEOUT_MS }, overrides.googleTransport);
  if (provider === "amazon") return new AmazonProductSource({ apiKey: env.SERP_API_KEY, timeoutMs: env.SERPAPI_TIMEOUT_MS }, overrides.googleTransport);
  return new MockProductSource();
}

export function createConfiguredProductSources(overrides: { googleTransport?: GoogleShoppingTransport } = {}): { sources: ProductSource[]; warnings: string[] } {
  return { sources: env.PRODUCT_SOURCE_PROVIDERS.map((provider: ProductSourceProvider) => createProductSource(provider, overrides)), warnings: [...env.PRODUCT_SOURCE_CONFIGURATION_WARNINGS] };
}
