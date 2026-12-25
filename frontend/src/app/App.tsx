import { MotionConfig } from "framer-motion";
import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@buywise/contracts";
import { AdvisorPanel } from "../components/advisor";
import { ComparisonBar } from "../components/comparison/ComparisonBar";
import { toggleComparisonSelection } from "../components/comparison/selection";
import { ComparisonResults } from "../components/comparison";
import { HomeSections } from "../components/home/HomeSections";
import { Header } from "../components/layout/Header";
import { PageContainer } from "../components/layout/PageContainer";
import { RequestError } from "../components/recommendations/RequestError";
import { Results } from "../components/recommendations/Results";
import { Searching } from "../components/recommendations/Searching";
import { SearchHero } from "../components/search/SearchHero";
import { sampleProducts } from "../config/runtime";
import { useComparison } from "../hooks/useComparison";
import { useRecommendations } from "../hooks/useRecommendations";
import { useSearchHistory } from "../hooks/useSearchHistory";

export default function App() {
  const [query, setQuery] = useSearchHistory();
  const [comparison, setComparison] = useState<Product[]>([]);
  const comparisonRequest = useComparison();
  const recommendation = useRecommendations(query);
  const results = useRef<HTMLDivElement>(null);
  const { data, isFetching, isError } = recommendation;
  const visibleComparison = useMemo(() => {
    if (!data) return comparison;
    const available = new Set([...data.products, ...(data.closeMatches ?? []), ...(data.slightlyOverBudget ?? [])].map((product) => product.id));
    return comparison.filter((item) => available.has(item.id));
  }, [comparison, data]);
  const selectedIds = useMemo(() => new Set(visibleComparison.map((product) => product.id)), [visibleComparison]);

  // The results replace the home page, so start at the top of them and move the keyboard there too.
  useEffect(() => { if (query !== null) { window.scrollTo({ top: 0 }); results.current?.focus({ preventScroll: true }); } }, [query]);

  function resetComparison() { comparisonRequest.cancel(); setComparison([]); }
  function submitQuery(next: string) { resetComparison(); setQuery(next.trim()); }
  function goHome() { resetComparison(); setQuery(null); window.scrollTo({ top: 0 }); }
  function toggleComparison(product: Product) { comparisonRequest.cancel(); setComparison((current) => toggleComparisonSelection(current, product)); }
  function compareSelected() { if (!data || visibleComparison.length < 2) return; comparisonRequest.compare({ products: visibleComparison, requirements: data.requirements, query: data.query }); }
  const retry = () => void recommendation.refetch();

  return <MotionConfig reducedMotion="user"><div className="bw-app">
    <Header onHome={goHome} demo={sampleProducts} />
    <PageContainer>
      <SearchHero onSubmit={submitQuery} isLoading={isFetching} query={query} />
      {query === null ? <HomeSections /> : <div ref={results} tabIndex={-1} className="bw-results" role="region" aria-label="Search results">
        {isFetching && <Searching query={query} />}
        {isError && !isFetching && <RequestError error={recommendation.error} onRetry={retry} onHome={goHome} />}
        {data && !isFetching && !isError && <>
          <Results key={data.requestId} response={data} selectedIds={selectedIds} onCompare={toggleComparison} onSearch={submitQuery} onRetry={retry} />
          {comparisonRequest.isError && comparisonRequest.error.kind !== "aborted" && <div role="alert" className="bw-notice bw-notice-error mt-6">{comparisonRequest.error.message} <button type="button" onClick={compareSelected} className="ml-2 font-semibold underline">Try comparison again</button></div>}
          {comparisonRequest.isPending && <p className="bw-notice bw-notice-info mt-6" role="status">Preparing your comparison…</p>}
          {comparisonRequest.data && <ComparisonResults response={comparisonRequest.data} />}
          {data.products.length > 0 && <AdvisorPanel key={`advisor-${data.requestId}`} response={data} selectedProducts={visibleComparison} comparison={comparisonRequest.data ?? null} onSearch={submitQuery} onCompare={compareSelected} />}
        </>}
      </div>}
    </PageContainer>
    <footer className="bw-footer">{sampleProducts ? "The products and prices here are samples. Nothing is for sale." : "BUYWISE sells nothing. You buy on the seller’s site."}</footer>
    <ComparisonBar products={visibleComparison} onRemove={(id) => { comparisonRequest.cancel(); setComparison((items) => items.filter((item) => item.id !== id)); }} onClear={resetComparison} onCompare={compareSelected} isLoading={comparisonRequest.isPending} />
  </div></MotionConfig>;
}
