import { ArrowUpRight } from "lucide-react";
import { REPOSITORY } from "../../config/links";
import { ThemeToggle } from "./ThemeToggle";

export function Header({ onHome, demo }: { onHome: () => void; demo: boolean }) {
  return <header className="bw-header" aria-label="BUYWISE navigation">
    <div className="bw-header-inner">
      <button type="button" className="bw-brand" onClick={onHome} aria-label="BUYWISE home">
        <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true"><rect width="32" height="32" rx="8" fill="var(--bw-accent)" /><path d="M9 16.5l5 5L23.5 11" fill="none" stroke="var(--bw-on-accent)" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" /></svg>
        BUYWISE
      </button>
      {demo && <span className="bw-tag">Demo</span>}
      <div className="ml-auto flex items-center gap-1">
        <a className="bw-text-link" href={REPOSITORY} target="_blank" rel="noopener noreferrer">GitHub <ArrowUpRight size={15} aria-hidden="true" /></a>
        <ThemeToggle />
      </div>
    </div>
  </header>;
}
