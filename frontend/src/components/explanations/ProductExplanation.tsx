import type { RecommendationProductExplanation } from "@buywise/contracts";

const unique = (values: string[]) => [...new Set(values)];

export function ProductExplanation({ productTitle, explanation }: { productTitle: string; explanation: RecommendationProductExplanation | null }) {
  if (!explanation) return null;
  const strengths = unique(explanation.strengths);
  const tradeoffs = unique(explanation.tradeoffs);
  if (!explanation.summary && strengths.length === 0 && tradeoffs.length === 0) return null;
  return <details className="bw-fit mt-5" data-testid={`product-explanation-${explanation.productId}`}>
    <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold" style={{ color: "var(--bw-success)" }}>Why it fits: {productTitle}</summary>
    <div className="bw-divider bw-secondary space-y-4 border-t px-4 py-4 text-sm">
      {explanation.summary && <p className="leading-6">{explanation.summary}</p>}
      {strengths.length > 0 && <div><h4 className="bw-text font-semibold">Strengths</h4><ul className="mt-1 list-disc space-y-1 pl-5">{strengths.map((strength) => <li key={strength}>{strength}</li>)}</ul></div>}
      {tradeoffs.length > 0 && <div><h4 className="bw-text font-semibold">Trade-offs</h4><ul className="mt-1 list-disc space-y-1 pl-5">{tradeoffs.map((tradeoff) => <li key={tradeoff}>{tradeoff}</li>)}</ul></div>}
    </div>
  </details>;
}
