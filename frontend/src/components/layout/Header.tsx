import { ShoppingBag, Sparkles } from "lucide-react";
import { ThemeSelector } from "./ThemeSelector";

interface HeaderProps {
  dataMode: "mock" | "api";
}

export function Header({ dataMode }: HeaderProps) {
  return (
    <header className="bw-header" aria-label="BUYWISE navigation">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="bw-brand-mark">
            <ShoppingBag size={19} aria-hidden="true" />
          </div>
          <div>
            <p className="bw-text text-lg font-semibold tracking-tight">BUYWISE</p>
            <p className="bw-muted hidden text-xs sm:block">Clearer product decisions</p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <span className="bw-status-pill hidden sm:inline-flex">
            <Sparkles size={13} className="bw-accent" aria-hidden="true" />
            {dataMode === "mock" ? "Local demo" : "Connected mode"}
          </span>
          <ThemeSelector />
        </div>
      </div>
    </header>
  );
}
