import type { RecommendationResponse } from "@buywise/contracts";
import { realSearchLinks, realSearchText } from "./realSearch";

/** Plain links to ordinary search pages. BUYWISE sends and reads nothing there. */
export function RealSearchLinks({ response }: { response: RecommendationResponse }) {
  const text = realSearchText(response);
  if (!text) return null;
  const near = response.products.length + (response.closeMatches?.length ?? 0) + (response.slightlyOverBudget?.length ?? 0);
  return <div className="bw-real" role="note">
    <p className="bw-real-links"><span>{near > 0 && "These are samples. "}Find real ones:</span> {realSearchLinks(text).map(({ name, href }) => <a key={name} href={href} target="_blank" rel="noopener noreferrer">{name}<span className="sr-only"> (opens in a new tab)</span></a>)}</p>
    <p className="bw-muted">Searches for “{text}”. BUYWISE doesn’t check those results.</p>
  </div>;
}
