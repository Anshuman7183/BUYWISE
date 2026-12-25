import { X } from "lucide-react";
import { SampleTag } from "../recommendations/SampleTag";
import type { Product } from "@buywise/contracts";

interface ComparisonBarProps { products: Product[]; onRemove: (id: string) => void; onClear: () => void; onCompare?: () => void; isLoading?: boolean; }

export function ComparisonBar({ products, onRemove, onClear, onCompare = () => undefined, isLoading = false }: ComparisonBarProps) {
  if (products.length === 0) return null;
  return <aside className="bw-comparison-bar" aria-label="Comparison selection">
    <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:px-6 lg:px-8">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <div className="shrink-0"><p className="bw-text text-sm font-semibold">Compare products</p><p className="bw-muted text-xs">{products.length} of 4 selected · choose at least 2</p></div>
        <div className="flex min-w-0 gap-2 overflow-x-auto">{products.map((product) => <span key={product.id} className="bw-chip max-w-60 shrink-0"><span className="truncate">{product.title}</span><SampleTag product={product} /><button type="button" onClick={() => onRemove(product.id)} aria-label={`Remove ${product.title} from comparison`} className=" inline-flex min-h-7 min-w-7 items-center justify-center rounded-full"><X size={13} aria-hidden="true" /></button></span>)}</div>
      </div>
      <div className="flex shrink-0 items-center gap-2"><button type="button" onClick={onClear} className="bw-btn bw-btn-ghost">Clear</button><button type="button" onClick={onCompare} aria-label={`Compare (${products.length})`} disabled={products.length < 2 || isLoading} className="bw-btn bw-btn-primary">{isLoading ? "Comparing…" : `Compare selected (${products.length})`}</button></div>
    </div>
  </aside>;
}
