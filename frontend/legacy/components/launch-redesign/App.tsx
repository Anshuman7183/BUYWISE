import { useMemo, useState } from "react";
import { SlowStartNotice } from "../components/recommendations/SlowStartNotice";
import type { Product } from "@buywise/contracts";
import { Header } from "../components/layout/Header";
import { PageContainer } from "../components/layout/PageContainer";
import { SearchHero } from "../components/search/SearchHero";
import { sampleProducts } from "../config/runtime";
import { DemoNotice } from "../components/recommendations/DemoNotice";
import { NotCovered } from "../components/recommendations/NotCovered";
import { RequirementSummary } from "../components/search/RequirementSummary";
import { ComparisonBar } from "../components/comparison/ComparisonBar";
import { ComparisonResults } from "../components/comparison";
import { EmptyResults } from "../components/recommendations/EmptyResults";
import { RecommendationGrid } from "../components/recommendations/RecommendationGrid";
import { ResultsHeader } from "../components/recommendations/ResultsHeader";
import { ResultsSkeleton } from "../components/recommendations/ResultsSkeleton";
import { ResultsWarning } from "../components/recommendations/ResultsWarning";
import { RecommendationOverview } from "../components/explanations";
import { emptyMessage } from "../components/recommendations/emptyMessage";
import { getDataMode, RecommendationClientError } from "../services/recommendationClient";
import { useRecommendations } from "../hooks/useRecommendations";
import { toggleComparisonSelection } from "../components/comparison/selection";
import { useComparison } from "../hooks/useComparison";
import { AdvisorPanel } from "../components/advisor";
import { HeroDecisionPreview } from "../components/home/HeroDecisionPreview";
import { CapabilityShowcase } from "../components/home/CapabilityShowcase";
import { DecisionWorkflow } from "../components/home/DecisionWorkflow";

export default function App() {
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const [comparison, setComparison] = useState<Product[]>([]);
  const comparisonRequest = useComparison();
  const dataMode = getDataMode();
  const recommendation = useRecommendations(submittedQuery);
  const visibleComparison = useMemo(() => {
    if (!recommendation.data) return comparison;
    const available = new Set([...recommendation.data.products, ...(recommendation.data.slightlyOverBudget ?? [])].map((product) => product.id));
    return comparison.filter((item) => available.has(item.id));
  }, [comparison, recommendation.data]);
  const selectedIds = useMemo(() => new Set(visibleComparison.map((product) => product.id)), [visibleComparison]);

  const slightlyOver = recommendation.data?.slightlyOverBudget ?? [];
  const closeMatches = recommendation.data?.closeMatches ?? [];

  function submitQuery(query: string) { comparisonRequest.cancel(); setComparison([]); setSubmittedQuery(query.trim()); }
  function toggleComparison(product: Product) { comparisonRequest.cancel(); setComparison((current) => toggleComparisonSelection(current, product)); }
  function compareSelected() { if (!recommendation.data || visibleComparison.length < 2) return; comparisonRequest.compare({ products: visibleComparison, requirements: recommendation.data.requirements }); }

  return <div className="bw-app">
    <Header dataMode={dataMode} />
    <PageContainer>
      {dataMode === "api" && sampleProducts && <DemoNotice />}
      <div className="bw-home-hero"><SearchHero onSubmit={submitQuery} isLoading={recommendation.isFetching} /><HeroDecisionPreview /></div>
      {recommendation.isFetching && <section aria-live="polite" className="bw-divider border-t py-10"><div className="mb-6 flex items-center gap-3"><span className="bw-skeleton h-2.5 w-2.5 rounded-full" /><p className="bw-secondary text-sm font-medium">Understanding your request · finding suitable products · preparing recommendations</p></div><SlowStartNotice /><ResultsSkeleton /></section>}
      {recommendation.isError && !recommendation.isFetching && <section role="alert" className="bw-notice bw-notice-error px-6 py-8"><h2 className="text-lg font-semibold">We couldn’t load recommendations</h2><p className="mt-2 text-sm leading-6">{getErrorMessage(recommendation.error, dataMode)}</p><button type="button" onClick={() => void recommendation.refetch()} className="bw-btn bw-btn-danger mt-5">Try again</button></section>}
      {recommendation.data && !recommendation.isFetching && !recommendation.isError && <section aria-labelledby="results-heading" className="bw-divider border-t py-10">
        {(dataMode === "mock" || recommendation.data.sources.some((source) => source.name === "mock")) && <p className="bw-notice bw-notice-info mb-6" role="note"><strong>Demo data.</strong> These products and prices are made up to show how BUYWISE works.</p>}
        <RequirementSummary requirements={recommendation.data.requirements} reader={recommendation.data.reader} />
        {recommendation.data.products.length > 0 && <RecommendationOverview explanation={recommendation.data.explanation} />}
        <div className="mt-10">
          <ResultsHeader response={recommendation.data} />
          <ResultsWarning warnings={recommendation.data.warnings} />
          {recommendation.data.products.length > 0 ? <RecommendationGrid products={recommendation.data.products} explanations={new Map((recommendation.data.explanation?.products ?? []).map((item) => [item.productId, item]))} selectedIds={selectedIds} onCompare={toggleComparison} /> : recommendation.data.demoExamples ? <NotCovered examples={recommendation.data.demoExamples} onSelect={submitQuery} /> : <EmptyResults message={emptyMessage(recommendation.data.sources, slightlyOver.length > 0, closeMatches.length > 0)} />}
          {closeMatches.length > 0 && <section aria-labelledby="close-heading" className="mt-10"><h3 id="close-heading" className="bw-section-title text-xl">Close, but doesn’t match</h3><p className="bw-muted mb-4 mt-1 text-sm">Within your budget, but each misses something you asked for.</p><RecommendationGrid products={closeMatches} explanations={new Map()} selectedIds={selectedIds} onCompare={toggleComparison} /></section>}
          {slightlyOver.length > 0 && <section aria-labelledby="over-budget-heading" className="mt-10"><h3 id="over-budget-heading" className="bw-section-title text-xl">A little over your budget</h3><p className="bw-muted mb-4 mt-1 text-sm">Up to 10% more than your maximum. Not part of the recommendations above.</p><RecommendationGrid products={slightlyOver} explanations={new Map()} selectedIds={selectedIds} onCompare={toggleComparison} /></section>}
          {comparisonRequest.isError && comparisonRequest.error.kind !== "aborted" && <div role="alert" className="bw-notice bw-notice-error mt-6">{comparisonRequest.error.message} <button type="button" onClick={compareSelected} className="ml-2 font-semibold underline">Try comparison again</button></div>}
          {comparisonRequest.isPending && <p className="bw-notice bw-notice-info mt-6" role="status">Preparing your comparison…</p>}
          {comparisonRequest.data && <ComparisonResults response={comparisonRequest.data} />}
          {recommendation.data.products.length > 0 && <AdvisorPanel key={recommendation.data.requestId} response={recommendation.data} selectedProducts={visibleComparison} comparison={comparisonRequest.data ?? null} onSearch={submitQuery} onCompare={compareSelected} />}
        </div>
      </section>}
      {!submittedQuery && !recommendation.isFetching && <><CapabilityShowcase /><DecisionWorkflow /></>}
    </PageContainer>
    <ComparisonBar products={visibleComparison} onRemove={(id) => { comparisonRequest.cancel(); setComparison((items) => items.filter((item) => item.id !== id)); }} onClear={() => { comparisonRequest.cancel(); setComparison([]); }} onCompare={compareSelected} isLoading={comparisonRequest.isPending} />
  </div>;
}

function getErrorMessage(error: unknown, dataMode: "mock" | "api") {
  if (error instanceof RecommendationClientError) {
    if (error.kind === "aborted") return "";
    if (error.kind === "malformed-response") return "The recommendation response was malformed. Please try again.";
    return error.message;
  }
  if (dataMode === "api") return "The backend is unavailable or returned an invalid response. Check the local backend and try again.";
  return "The local recommendation data could not be loaded. Please try again.";
}
