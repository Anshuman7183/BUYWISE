import type { ParsedRequirements, RecommendationResponse } from "@buywise/contracts";
import type { ReactNode } from "react";

const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);

function budgetText({ min, max }: ParsedRequirements["budget"]): string {
  if (min !== null && max !== null) return `${money(min)} to ${money(max)}`;
  if (max !== null) return `Up to ${money(max)}`;
  return min !== null ? `${money(min)} or more` : "Not given";
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt className="bw-muted text-xs font-semibold uppercase tracking-wide">{label}</dt><dd className="bw-text mt-1 text-sm font-medium">{children}</dd></div>;
}

/** Shows what was understood from the request, and what read it. This is the live AI part. */
export function RequirementSummary({ requirements, reader }: { requirements: ParsedRequirements; reader?: RecommendationResponse["reader"] }) {
  // The budget has its own column, and uses nobody typed are left out.
  const mustHaves = [...new Set([...requirements.constraints, ...requirements.priorities])]
    .filter((value) => !/\b(under|below|above|within|upto|up to|max|min|budget|inr|rs)\b|₹/i.test(value));
  return <section aria-labelledby="requirements-heading" className="bw-overview glass-standard mt-8">
    <h2 id="requirements-heading" className="bw-section-title text-lg">How I read your request</h2>
    <dl className="mt-4 grid gap-4 sm:grid-cols-4">
      <Row label="Product">{requirements.productTerms?.[0] ?? requirements.category ?? "None found"}</Row>
      <Row label="Budget">{budgetText(requirements.budget)}</Row>
      <Row label="Must-haves">{mustHaves.length ? <span className="flex flex-wrap gap-2">{mustHaves.map((value) => <span key={value} className="bw-chip">{value}</span>)}</span> : "None"}</Row>
      {reader && <Row label="Read by">{reader === "gemini" ? "Google Gemini" : "Backup rules"}</Row>}
    </dl>
  </section>;
}
