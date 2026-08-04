import type { RecommendationExplanation } from "@buywise/contracts";

export function RecommendationOverview({ explanation }: { explanation: RecommendationExplanation | null }) {
  if (!explanation) return null;
  return <section aria-labelledby="recommendation-explanation-heading" className="bw-overview glass-standard mt-6">
    <p className="bw-eyebrow" style={{ color: "var(--bw-success)" }}>Grounded recommendation context</p>
    <h2 id="recommendation-explanation-heading" className="bw-section-title mt-1 text-lg">How these recommendations fit</h2>
    <p className="bw-secondary mt-2 max-w-3xl text-sm leading-6">{explanation.overview}</p>
  </section>;
}
