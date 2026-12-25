import { Moon, Sun } from "lucide-react";
import { useAppearance } from "../../hooks/useAppearance";

/** Follows the computer's setting until it is pressed. */
export function ThemeToggle() {
  const { resolved, setMode } = useAppearance();
  const next = resolved === "dark" ? "light" : "dark";
  const Icon = next === "light" ? Sun : Moon;
  return <button type="button" className="bw-icon-btn" aria-label={`Switch to ${next} mode`} onClick={() => setMode(next)}><Icon size={18} aria-hidden="true" /></button>;
}
