import type { ParsedRequirements } from "@buywise/contracts";

export type ExplanationProductContext = {
  productId: string;
  title: string;
  merchant: string;
  price: number | null;
  originalPrice: number | null;
  rating: number | null;
  reviewCount: number | null;
  category: string | null;
  availability: string | null;
  specifications: Record<string, string>;
  position: number;
  matchedSignals: string[];
  missingSignals: string[];
};

export type RecommendationExplanationContext = { query: string; requirements: ParsedRequirements; products: ExplanationProductContext[] };
export type ProductExplanation = { productId: string; summary: string; strengths: string[]; tradeoffs: string[] };
export type RecommendationExplanation = { overview: string; products: ProductExplanation[] };
export interface RecommendationExplanationProvider { readonly name: string; generateExplanation(context: RecommendationExplanationContext, options?: { signal?: AbortSignal }): Promise<RecommendationExplanation>; }
export type RecommendationExplanationServiceResult = { explanation: RecommendationExplanation | null; provider: string; fallbackUsed: boolean; warning: string | null; durationMs: number };
