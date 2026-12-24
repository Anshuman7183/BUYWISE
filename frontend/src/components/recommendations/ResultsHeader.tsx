import { Clock3, PackageSearch } from "lucide-react";
import type { RecommendationResponse } from "@buywise/contracts";

const sourceName = (name: string) => name === "mock" ? "Demo data" : name === "shopify_catalog" ? "Shopify Catalog" : name;

export function ResultsHeader({ response }: { response: RecommendationResponse }) {
  const generatedAt = new Date(response.generatedAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" });
  return <>
    <div className="bw-divider mb-6 flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between"><div><p className="bw-accent inline-flex items-center gap-2 text-sm font-semibold"><PackageSearch size={16} aria-hidden="true" /> Recommendations</p><h2 id="results-heading" className="bw-section-title mt-1 text-2xl sm:text-3xl">{response.products.length > 0 ? "Good options to start with" : "No recommendation"}</h2><p className="bw-muted mt-2 max-w-2xl text-sm">For &quot;{response.query}&quot; · {response.products.length} {response.products.length === 1 ? "product" : "products"}</p></div><p className="bw-muted inline-flex items-center gap-1.5 text-xs"><Clock3 size={14} aria-hidden="true" /> Updated {generatedAt}</p></div>
    {response.sources.length > 0 && <div className="mb-6 flex flex-wrap gap-2" aria-label="Recommendation sources">{response.sources.map((source) => <span key={source.name} className="bw-status-pill"><span className="bw-text font-semibold">{sourceName(source.name)}</span> · {source.status} · {source.productCount} products{source.message ? ` · ${source.message}` : ""}</span>)}</div>}
  </>;
}
