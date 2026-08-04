import { Check, GitCompareArrows, Heart, Sparkles } from "lucide-react";
import { useState } from "react";
import fixture from "@buywise/contracts/fixtures/recommendation-success.json";

type PreviewMode = "ranked" | "tradeoffs" | "why";

const modes: Array<{ id: PreviewMode; label: string }> = [
  { id: "ranked", label: "Ranked options" },
  { id: "tradeoffs", label: "Trade-offs" },
  { id: "why", label: "Why it ranks" }
];

const money = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });

export function HeroDecisionPreview() {
  const [mode, setMode] = useState<PreviewMode>("ranked");
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [compared, setCompared] = useState<Set<string>>(new Set());
  const explanations = new Map((fixture.explanation?.products ?? []).map((item) => [item.productId, item]));
  const products = fixture.products.slice(0, 3);

  return <section className="bw-preview glass-elevated" aria-label="Example BUYWISE decision preview">
    <div className="flex items-start justify-between gap-3">
      <div><p className="bw-eyebrow">Example BUYWISE decision</p><h2 className="bw-section-title mt-1 text-xl">A clearer shortlist, in context</h2><p className="bw-muted mt-1 text-xs">Deterministic demonstration · not a live recommendation</p></div>
      <Sparkles className="bw-accent shrink-0" size={18} aria-hidden="true" />
    </div>
    <div className="bw-preview-modes mt-5" role="group" aria-label="Preview mode">
      {modes.map((item) => <button key={item.id} type="button" className="glass-control glass-control-segment" aria-pressed={mode === item.id} onClick={() => setMode(item.id)}>{item.label}</button>)}
    </div>
    <div className="mt-4 grid gap-2.5">
      {products.map((product, index) => {
        const explanation = explanations.get(product.id);
        const isSaved = saved.has(product.id);
        const isCompared = compared.has(product.id);
        return <article key={product.id} className={`bw-preview-product ${index === 0 ? "bw-preview-product-top" : ""}`}>
          <div className="flex min-w-0 items-start gap-3">
            <span className="bw-preview-rank" aria-label={`Rank ${index + 1}`}>{index + 1}</span>
            <div className="min-w-0 flex-1"><div className="flex items-center gap-2"><h3 className="truncate text-sm font-semibold">{product.title}</h3>{index === 0 && <span className="bw-preview-badge">Top recommendation</span>}</div><p className="bw-muted mt-1 text-xs">{money.format(product.price ?? 0)} · {product.merchant}</p></div>
            <div className="flex shrink-0 gap-1"><button type="button" className="glass-control glass-control-icon" aria-label={`${isSaved ? "Remove" : "Save"} ${product.title} in example preview`} aria-pressed={isSaved} onClick={() => setSaved((current) => { const next = new Set(current); if (next.has(product.id)) next.delete(product.id); else next.add(product.id); return next; })}><Heart size={14} fill={isSaved ? "currentColor" : "none"} aria-hidden="true" /></button><button type="button" className="glass-control glass-control-icon" aria-label={`${isCompared ? "Remove" : "Select"} ${product.title} in example comparison`} aria-pressed={isCompared} onClick={() => setCompared((current) => { const next = new Set(current); if (next.has(product.id)) next.delete(product.id); else next.add(product.id); return next; })}><GitCompareArrows size={14} aria-hidden="true" /></button></div>
          </div>
          <div className="mt-3 border-t border-[var(--bw-border)] pt-2.5 text-xs">
            {mode === "ranked" && <p className="bw-secondary"><span className="bw-muted">Memory:</span> {product.specifications.memory ?? "Not listed"} · <span className="bw-muted">Source:</span> {product.source}</p>}
            {mode === "tradeoffs" && <p className="bw-secondary"><span className="bw-muted">Price position:</span> {index === 0 ? "Highest in this shortlist" : index === products.length - 1 ? "Lowest in this shortlist" : "Middle of this shortlist"}</p>}
            {mode === "why" && <p className="bw-secondary"><Check size={13} className="mr-1 inline text-[var(--bw-success)]" aria-hidden="true" />{explanation?.summary ?? "Included for a balanced shortlist."}</p>}
          </div>
        </article>;
      })}
    </div>
    <p className="bw-muted mt-4 text-[11px]">Preview actions are local only. Run a search to compare real results.</p>
  </section>;
}
