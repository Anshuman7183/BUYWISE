import { ArrowUpRight } from "lucide-react";
import { QUESTIONS, REPOSITORY } from "../../config/links";

const STEPS = [
  ["Read", "Gemini turns your sentence into a product, a budget and must-haves. If it is unavailable, simple word rules take over and the page tells you."],
  ["Check", "Anything over budget or missing a must-have is taken out of the ranking. If you didn’t ask for a product, nothing is recommended."],
  ["Rank", "Plain code, not AI, compares the specs you asked about. Every option shows its reason and what you give up."]
];

// From eval/RESULTS-unseen.md.
const UNSEEN = [
  { score: "15 of 15", label: "products read correctly" },
  { score: "15 of 15", label: "budgets read correctly" },
  { score: "6 of 6", label: "declined when it should" }
];

// From eval/RESULTS.md and eval/RESULTS-dev.md.
const DEVELOPMENT = [
  { gemini: "31 of 31", label: "requests declined when they should be", rules: "32 of 32" },
  { gemini: "63 of 66", label: "requests answered when they could be", rules: "68 of 68" },
  { gemini: "21 of 21", label: "products understood in Hindi, Hinglish and misspelt requests", rules: "15 of 22" }
];

const PARTS = [
  ["Reading", "Google Gemini on the free tier, with word rules as the backup"],
  ["Ranking", "TypeScript rules with tests, so the same request gives the same order"],
  ["App", "React and Express, sharing one set of Zod contracts"],
  ["Checks", "Unit tests on every pull request, and a real-browser test before each release"]
];

export function HomeSections() {
  return <>
    <section aria-labelledby="how-heading" className="bw-home-section">
      <h2 id="how-heading">How it works</h2>
      <ol className="bw-steps">{STEPS.map(([title, text], index) => <li key={title}><span className="bw-step-number" aria-hidden="true">{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}</ol>
    </section>
    <section aria-labelledby="scores-heading" className="bw-home-section">
      <h2 id="scores-heading">Measured, with the misses included</h2>
      <p className="bw-section-note">20 questions written by an outside AI reviewer and not seen while building, run once. It is a small set, and it scores how requests are read, not how products are ranked.</p>
      <dl className="bw-scores">{UNSEEN.map(({ score, label }) => <div key={label}><dt>{label}</dt><dd><strong>{score}</strong></dd></div>)}</dl>
      <h3 className="bw-dev-title">Development scores</h3>
      <p className="bw-section-note">These questions were used while building BUYWISE, so they flatter it. They were run against a live catalogue, not these samples.</p>
      <ul className="bw-dev">{DEVELOPMENT.map(({ gemini, label, rules }) => <li key={label}><strong>{gemini}</strong> {label} <span className="bw-muted">(backup rules: {rules})</span></li>)}</ul>
      <p className="bw-section-note"><a href={QUESTIONS} target="_blank" rel="noopener noreferrer">See the questions and results <ArrowUpRight size={15} aria-hidden="true" /></a></p>
    </section>
    <section aria-labelledby="built-heading" className="bw-home-section">
      <h2 id="built-heading">How it was built</h2>
      <dl className="bw-parts">{PARTS.map(([title, text]) => <div key={title}><dt>{title}</dt><dd>{text}</dd></div>)}</dl>
      <a className="bw-btn bw-btn-secondary mt-8" href={REPOSITORY} target="_blank" rel="noopener noreferrer">View the code on GitHub <ArrowUpRight size={16} aria-hidden="true" /></a>
    </section>
  </>;
}
