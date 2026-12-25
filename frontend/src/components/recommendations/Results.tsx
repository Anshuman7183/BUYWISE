import { motion } from "framer-motion";
import type { Product, RecommendationResponse } from "@buywise/contracts";
import { HOME_EXAMPLES } from "../../config/examples";
import { RequestSummary } from "../search/RequestSummary";
import { readRequest } from "../search/readRequest";
import { RealSearchLinks } from "../search/RealSearchLinks";
import { ProductCard } from "./ProductCard";
import { resultState } from "./resultState";
import { StateMessage } from "./StateMessage";

interface ResultsProps {
  response: RecommendationResponse;
  selectedIds: Set<string>;
  onCompare: (product: Product) => void;
  onSearch: (query: string) => void;
  onRetry: () => void;
}

const rise = (order: number) => ({ initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.32, delay: Math.min(0.2 + order * 0.05, 0.5) } });

export function Results({ response, selectedIds, onCompare, onSearch, onRetry }: ResultsProps) {
  const state = resultState(response);
  const examples = (list: string[]) => list.map((label) => ({ label, onSelect: () => onSearch(label) }));
  const { product: productName } = readRequest(response.query, response.requirements);
  const demo = response.sources.some((source) => source.name === "mock");
  const tooLow = response.warnings.some((warning) => /too low/i.test(warning));
  const covered = HOME_EXAMPLES.slice(0, 4);

  return <>
    <RequestSummary response={response} />
    {demo && !tooLow && ["options", "near", "none", "not-covered"].includes(state) && <RealSearchLinks response={response} />}
    {state === "declined" && <StateMessage title="Nothing to recommend for that" note="Try a request like" steps={examples(covered)}>BUYWISE couldn’t find a product to shop for in your request, so it isn’t guessing. Name the product, and a budget if you have one.</StateMessage>}
    {state === "not-covered" && <StateMessage title={productName ? `The demo has no samples for “${productName}”` : "The demo doesn’t cover this yet"} note="It does cover" steps={examples(response.demoExamples ?? [])}>Your request was understood. The demo has samples in {response.demoExamples?.length} categories, and it won’t show you something else instead.</StateMessage>}
    {state === "too-low" && <StateMessage title="That budget is too low" steps={productName ? [{ label: `See every ${productName}`, onSelect: () => onSearch(productName) }] : examples(covered)}>{response.warnings.find((warning) => /too low/i.test(warning)) ?? "Nothing fits inside your budget. Try a higher one."}</StateMessage>}
    {state === "none" && <StateMessage title="Nothing suitable found" note="Try a request like" steps={examples(covered)}>{response.warnings[0] ?? "No option matched this request, so nothing is recommended."}</StateMessage>}
    {state === "source-failed" && <StateMessage title="The product search isn’t working right now" steps={[{ label: "Try again", onSelect: onRetry }]}>Your request was understood, but there are no products to rank. Please try again in a few minutes.</StateMessage>}
    {(state === "options" || state === "near") && <Shortlist response={response} selectedIds={selectedIds} onCompare={onCompare} />}
  </>;
}

function Shortlist({ response, selectedIds, onCompare }: Pick<ResultsProps, "response" | "selectedIds" | "onCompare">) {
  const { products, warnings } = response;
  const reasons = new Map((response.explanation?.products ?? []).map((item) => [item.productId, item]));
  const best = products.find((product) => product.bestValue);
  const [top] = products;
  const others = products.slice(1).filter((product) => product !== best);
  const isUnchecked = (warning: string) => /can't check|no real brands/i.test(warning);
  const card = (product: Product, extra: { variant?: "top" | "value"; label?: string; overBudget?: number } = {}) => <ProductCard product={product} selected={selectedIds.has(product.id)} compareDisabled={selectedIds.size >= 4} onCompare={onCompare} explanation={reasons.get(product.id) ?? null} {...extra} />;
  const max = response.requirements.budget.max;
  const rows = (list: Product[], overBudget = false) => <ul className="bw-rows">{list.map((product, index) => <motion.li key={product.id} {...rise(index + 2)}>{card(product, overBudget && max !== null && product.price !== null ? { overBudget: product.price - max } : {})}</motion.li>)}</ul>;
  const close = response.closeMatches ?? [];
  const over = response.slightlyOverBudget ?? [];

  return <section aria-labelledby="results-heading">
    <h2 id="results-heading" className="bw-results-title">{products.length ? `${products.length} ${top!.source === "mock" ? "sample " : ""}${products.length === 1 ? "option fits" : "options fit"}` : "Nothing fits everything you asked for"}</h2>
    {warnings.filter(isUnchecked).map((warning) => <p key={warning} className="bw-unchecked" role="note">{warning}</p>)}
    {warnings.filter((warning) => !isUnchecked(warning)).length > 0 && <p className="bw-results-note">{warnings.filter((warning) => !isUnchecked(warning)).join(" ")}</p>}

    {top && <div className={best ? "bw-picks bw-picks-two" : "bw-picks"}>
      {/* Without reasons there is no ranking to stand behind, so the card isn't called a top pick. */}
      <motion.div {...rise(0)}>{card(top, { variant: "top", label: response.explanation ? "Top pick" : "First option" })}</motion.div>
      {best && <motion.div {...rise(1)}>{card(best, { variant: "value", label: "Best value" })}</motion.div>}
    </div>}
    {others.length > 0 && <div className="bw-group"><h3 className="bw-group-title">Other options that fit</h3>{rows(others)}</div>}
    {close.length > 0 && <section aria-labelledby="close-heading" className="bw-group"><h3 id="close-heading" className="bw-group-title">Close, but doesn’t match</h3><p className="bw-results-note">Within your budget, but each misses something you asked for.</p>{rows(close)}</section>}
    {over.length > 0 && <section aria-labelledby="over-budget-heading" className="bw-group"><h3 id="over-budget-heading" className="bw-group-title">A little over your budget</h3><p className="bw-results-note">Up to 10% more than your maximum, so not ranked with the rest.</p>{rows(over, true)}</section>}
  </section>;
}
