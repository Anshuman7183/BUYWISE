import { Check, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { frontendRuntime, sampleProducts } from "../../config/runtime";
import { ExampleQueries } from "./ExampleQueries";
import { SearchForm } from "./SearchForm";
import { CategoryLaunchers } from "../home/CategoryLaunchers";

interface SearchHeroProps {
  onSubmit: (query: string) => void;
  isLoading: boolean;
}

export function SearchHero({ onSubmit, isLoading }: SearchHeroProps) {
  const [initialQuery, setInitialQuery] = useState("");
  return <>
    <section className="bw-hero">
      <div className="bw-hero-grid">
      <div className="relative min-w-0">
        <p className="bw-status-pill mb-5 uppercase tracking-[0.13em]">
          <ShieldCheck size={14} aria-hidden="true" /> Research before you buy
        </p>
        <h1>
          Make your next purchase feel <span className="bw-accent">clear.</span>
        </h1>
        <p className="bw-hero-copy mt-5">
          Tell BUYWISE what matters to you. We’ll organize the options, surface the trade-offs, and help you choose with confidence.
        </p>
        <div className="mt-8 max-w-3xl">
          <SearchForm onSubmit={onSubmit} isLoading={isLoading} initialQuery={initialQuery} />
          {frontendRuntime.dataMode === "api" && <p className="bw-muted mt-2 text-xs">Your request is processed by Google Gemini. Don’t type private details.</p>}
          <ExampleQueries onSelect={onSubmit} />
        </div>
        <div className="bw-muted mt-5 flex flex-wrap gap-x-5 gap-y-2 text-xs">
          {["Natural-language search", sampleProducts ? "Sample products" : "Seller links", "No purchase on BUYWISE"].map((item) => (
            <span key={item} className="inline-flex items-center gap-1.5"><Check size={14} style={{ color: "var(--bw-success)" }} aria-hidden="true" />{item}</span>
          ))}
        </div>
      </div>
      <div className="hidden lg:block"><div className="bw-hero-preview"><p className="bw-muted mb-3 text-xs font-semibold uppercase tracking-[0.13em]">See the journey</p><p className="bw-text text-sm font-medium">Search naturally, then see ranked options, trade-offs, and guidance in one place.</p><div className="mt-4 grid gap-2"><span className="bw-status-pill">01 · Tell us what matters</span><span className="bw-status-pill">02 · Review the shortlist</span><span className="bw-status-pill">03 · Ask what matters next</span></div></div></div>
      </div>
    </section>
    <CategoryLaunchers onSelect={setInitialQuery} />
  </>;
}
