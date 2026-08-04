import type {
  Product as CanonicalProduct,
  RecommendationResponse
} from "@buywise/contracts";
import type { Product as UiProduct } from "../types/product";

export function mapCanonicalProduct(
  product: CanonicalProduct,
  summary: string | null = null
): UiProduct {
  return {
    id: product.id,
    name: product.title,
    source: product.source,
    price: product.price,
    rating: product.rating,
    reviewCount: product.reviewCount,
    image: product.imageUrl ?? undefined,
    buyUrl: product.productUrl,
    category: product.category ?? undefined,
    brand: product.brand ?? undefined,
    summary: summary ?? undefined,
    aiRecommendation: summary ?? undefined
  };
}

export function mapRecommendationResponse(
  response: RecommendationResponse
): UiProduct[] {
  return response.products.map((product) =>
    mapCanonicalProduct(product, response.summary)
  );
}
