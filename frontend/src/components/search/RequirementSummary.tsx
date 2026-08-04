import type { ParsedRequirements } from "@buywise/contracts";
import type { ReactNode } from "react";

function Badge({ children }: { children: ReactNode }) {
  return <span className="bw-chip">{children}</span>;
}

export function RequirementSummary({ requirements }: { requirements: ParsedRequirements }) {
  const money = (value: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(value);
  const fields: Array<[string, string]> = [];
  if (requirements.category) fields.push(["Category", requirements.category]);
  if (requirements.budget.min !== null) fields.push(["Minimum budget", money(requirements.budget.min)]);
  if (requirements.budget.max !== null) fields.push(["Maximum budget", money(requirements.budget.max)]);
  const groups: Array<[string, string[]]> = [
    ["Intended uses", requirements.intendedUses],
    ["Priorities", requirements.priorities],
    ["Constraints", requirements.constraints]
  ].filter(([, values]) => values.length > 0) as Array<[string, string[]]>;
  if (fields.length === 0 && groups.length === 0) return null;

  return <section aria-labelledby="requirements-heading" className="bw-overview glass-standard mt-8">
    <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between"><div><p className="bw-eyebrow">What BUYWISE understood</p><h2 id="requirements-heading" className="bw-section-title mt-1 text-lg">Your shopping brief</h2></div><p className="bw-muted text-xs">Based on your search</p></div>
    <div className="mt-4 flex flex-wrap gap-2">{fields.map(([label, value]) => <Badge key={label}><span className="bw-muted mr-1">{label}:</span>{value}</Badge>)}{groups.map(([label, values]) => <div key={label} className="flex flex-wrap items-center gap-2"><span className="bw-accent text-xs font-semibold">{label}</span>{values.map((value) => <Badge key={`${label}-${value}`}>{value}</Badge>)}</div>)}</div>
  </section>;
}
