import { useEffect, useState } from "react";

/** Free hosting sleeps when idle, so explain a long first load. */
export function SlowStartNotice({ afterMs = 6000 }: { afterMs?: number }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), afterMs);
    return () => window.clearTimeout(timer);
  }, [afterMs]);
  return slow ? <p className="bw-notice bw-notice-info mb-6" role="status">Still working. The free server sleeps when nobody is using it, so the first search can take about a minute.</p> : null;
}
