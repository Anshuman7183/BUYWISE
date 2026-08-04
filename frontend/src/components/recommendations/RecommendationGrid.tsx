import type { Product, RecommendationProductExplanation } from "@buywise/contracts";
import { ProductCard } from "./ProductCard";

interface RecommendationGridProps {
  products: Product[];
  selectedIds: Set<string>;
  onCompare: (product: Product) => void;
  explanations?: Map<string, RecommendationProductExplanation>;
}

export function RecommendationGrid({ products, selectedIds, onCompare, explanations = new Map() }: RecommendationGridProps) {
  return (
    <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} selected={selectedIds.has(product.id)} compareDisabled={selectedIds.size >= 4} onCompare={onCompare} explanation={explanations.get(product.id) ?? null} />
      ))}
    </div>
  );
}
