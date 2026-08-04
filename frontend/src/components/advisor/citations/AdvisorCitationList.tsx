import type { AdvisorCitation } from "@buywise/contracts";
import { AdvisorCitationCard } from "./AdvisorCitationCard";
export function AdvisorCitationList({ citations }: { citations: AdvisorCitation[] }) { if (citations.length === 0) return null; return <section aria-label="Sources used for this answer" className="bw-citations"><h4 className="bw-muted mb-2 text-xs font-semibold uppercase tracking-wide">Sources used ({citations.length})</h4><ol className="grid min-w-0 gap-2">{citations.map((citation) => <AdvisorCitationCard key={citation.citationId} citation={citation} />)}</ol></section>; }
