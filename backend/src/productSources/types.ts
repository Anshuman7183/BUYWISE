import type { ParsedRequirements } from "@buywise/contracts";

export interface ProductSearchRequest {
  query: string;
  requirements: ParsedRequirements;
  limit?: number;
}

export interface ProductCandidate {
  sourceId: string | null;
  title: string;
  merchant: string | null;
  price: number | null;
  originalPrice: number | null;
  currency: string | null;
  rating: number | null;
  reviewCount: number | null;
  merchantUrl: string | null;
  productPageUrl: string | null;
  imageUrl: string | null;
  delivery: string | null;
  availability?: string | null;
  snippet: string | null;
  /** Only the demo catalogue has these today. */
  specifications?: Record<string, string>;
  /** When the source was asked, if that was before now (a cached result). */
  checkedAt?: string;
}

export interface ProductSourceResult {
  source: string;
  status: "success" | "partial" | "failed";
  products: ProductCandidate[];
  warnings: string[];
  durationMs: number;
}

export interface ProductSource {
  readonly name: string;
  search(request: ProductSearchRequest, options?: { signal?: AbortSignal }): Promise<ProductSourceResult>;
}
