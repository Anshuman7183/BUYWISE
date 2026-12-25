import { SlowStartNotice } from "./SlowStartNotice";

/** Shown while the real request is running. */
export function Searching({ query }: { query: string }) {
  return <section aria-live="polite" aria-busy="true">
    <div className="bw-reading"><h2 className="bw-label">Reading your request</h2><p className="bw-sentence">“{query}”</p></div>
    <SlowStartNotice />
    <div className="bw-placeholder" aria-hidden="true"><div /><div /><div /></div>
  </section>;
}
