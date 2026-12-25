import { motion } from "framer-motion";
import type { RecommendationResponse } from "@buywise/contracts";
import { readRequest } from "./readRequest";

/** The sentence first, then what was read from it. The chips animate, but they are on the page at once. */
export function RequestSummary({ response }: { response: RecommendationResponse }) {
  const { product, budget, mustHaves } = readRequest(response.query, response.requirements);
  const parts = [
    { label: "Product", values: product ? [product] : [], none: "None found" },
    { label: "Budget", values: budget ? [budget] : [], none: "Not given" },
    { label: "Must-haves", values: mustHaves, none: "None given" }
  ];
  let order = 0;
  return <section aria-labelledby="reading-heading" className="bw-reading">
    <h2 id="reading-heading" className="bw-label">How your request was read</h2>
    <p className="bw-sentence">“{response.query}”</p>
    <dl className="bw-reading-parts">
      {parts.map(({ label, values, none }) => <div key={label}><dt>{label}</dt><dd>{!values.length && <span className="bw-not-said">{none}</span>}{values.map((value) => <motion.span key={value} className="bw-chip" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, delay: 0.07 * order++ }}>{value}</motion.span>)}</dd></div>)}
      {response.reader && <div><dt>Read by</dt><dd><span className="bw-reader">{response.reader === "gemini" ? "Google Gemini" : "Backup word rules"}</span></dd></div>}
    </dl>
  </section>;
}
