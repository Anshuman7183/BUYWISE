import { useEffect, useState } from "react";

/** Free hosting sleeps when idle, so explain a long first load. */
export function SlowStartNotice({ afterMs = 5000 }: { afterMs?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), afterMs);
    return () => window.clearTimeout(timer);
  }, [afterMs]);
  return slow ? <div className="bw-state bw-state-small" role="status"><h2>The server may be waking up</h2><p>It runs on a free plan that sleeps when nobody is using it. The first search can take about a minute, and later ones are quick. Your results will appear here, so you can leave this page open.</p></div> : null;
}
