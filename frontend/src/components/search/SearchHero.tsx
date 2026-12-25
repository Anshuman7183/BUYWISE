import { motion } from "framer-motion";
import { frontendRuntime, sampleProducts } from "../../config/runtime";
import { HOME_EXAMPLES } from "../../config/examples";
import { SearchForm } from "./SearchForm";

interface SearchHeroProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
  /** The current request. While there is one, only the search bar is shown. */
  query: string | null;
}

export function SearchHero({ onSubmit, isLoading, query }: SearchHeroProps) {
  const compact = query !== null;
  return <div className={compact ? "bw-searchbar" : "bw-hero"}>
    {!compact && <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45 }}>
      <h1>Say what you need. <span className="bw-accent">See what fits, and why.</span></h1>
      <p className="bw-hero-copy">Type it the way you’d say it, in English, Hindi or Hinglish. BUYWISE picks out the product, budget and must-haves, then ranks what fits.</p>
    </motion.div>}
    <motion.div layout="position" transition={{ duration: 0.35, ease: [0.2, 0.8, 0.2, 1] }} className="bw-hero-search">
      <SearchForm onSubmit={onSubmit} isLoading={isLoading} initialQuery={query ?? ""} />
    </motion.div>
    {!compact && <>
      <div className="bw-examples" role="group" aria-label="Examples">
        {HOME_EXAMPLES.map((example) => <button type="button" key={example} onClick={() => onSubmit(example)} className="bw-example">{example}</button>)}
      </div>
      <p className="bw-hero-note" role="note">
        {sampleProducts && <><strong>This is a demo.</strong> The products and prices are samples. </>}
        {frontendRuntime.dataMode === "api" ? "Google Gemini reads your request live, so don’t type private details." : "It is running without its server, so requests are read by simple matching."}
      </p>
    </>}
  </div>;
}
