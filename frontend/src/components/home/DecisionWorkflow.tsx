import { CheckCircle2, GitCompareArrows, MessageCircleQuestion, Search, Sparkles } from "lucide-react";

const steps = [[Search, "Describe your needs"], [Sparkles, "Review ranked options"], [GitCompareArrows, "Compare the trade-offs"], [MessageCircleQuestion, "Ask BUYWISE"], [CheckCircle2, "Make the final decision"]] as const;

export function DecisionWorkflow() {
  return <section aria-labelledby="decision-workflow-heading" className="bw-home-section"><div className="bw-workflow glass-subtle"><div className="mb-5"><p className="bw-eyebrow">A calmer path to buy</p><h2 id="decision-workflow-heading" className="bw-section-title mt-1 text-2xl">Your decision, made clearer</h2></div><ol className="bw-workflow-list">{steps.map(([Icon, label], index) => <li key={label} className="bw-workflow-step"><span className="bw-workflow-icon"><Icon size={17} aria-hidden="true" /></span><span><strong className="block text-sm">{String(index + 1).padStart(2, "0")}</strong><span className="bw-muted text-sm">{label}</span></span></li>)}</ol></div></section>;
}
