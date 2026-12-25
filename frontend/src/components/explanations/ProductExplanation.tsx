import type { RecommendationProductExplanation } from "@buywise/contracts";

const unique = (values: string[]) => [...new Set(values)];

/** Why the product is here and what it gives up, always visible. `lead` replaces the reason. `short` is for list rows, where the price is already beside it. */
export function ProductExplanation({ explanation, lead, short = false }: { explanation: RecommendationProductExplanation | null; lead?: string; short?: boolean }) {
  const strengths = lead ? [lead] : unique(explanation?.strengths ?? []);
  const tradeoffs = unique(explanation?.tradeoffs ?? []);
  // The summary repeats the lists, so it is used only when they are empty.
  const all = strengths.length || tradeoffs.length ? strengths : explanation ? [explanation.summary] : [];
  const reasons = short && all.length ? [[...all].sort((a, b) => Number(b.startsWith("The cheapest")) - Number(a.startsWith("The cheapest"))).join("; ")] : all;
  const given = short ? [tradeoffs.find((tradeoff) => !tradeoff.startsWith("Costs")) ?? tradeoffs[0]].filter((tradeoff) => tradeoff !== undefined) : tradeoffs;
  if (!reasons.length && !given.length) return null;
  return <dl className="bw-why">
    {reasons.length > 0 && <div><dt>Why</dt>{reasons.map((reason) => <dd key={reason}>{reason}</dd>)}</div>}
    {given.length > 0 && <div><dt>Trade-off</dt>{given.map((tradeoff) => <dd key={tradeoff}>{tradeoff}</dd>)}</div>}
  </dl>;
}
