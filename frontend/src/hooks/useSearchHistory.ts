import { useEffect, useState } from "react";

const read = (): string | null => { const query: unknown = window.history.state?.query; return typeof query === "string" && query ? query : null; };

/** Keeps the request in the browser history, so Back returns to the last search. It is not put in the address. */
export function useSearchHistory() {
  const [query, setQuery] = useState(read);
  useEffect(() => {
    const update = () => setQuery(read());
    window.addEventListener("popstate", update);
    return () => window.removeEventListener("popstate", update);
  }, []);
  const go = (next: string | null) => { if (next !== query) window.history.pushState({ query: next }, ""); setQuery(next); };
  return [query, go] as const;
}
