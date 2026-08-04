import { Laptop, Moon, Sun } from "lucide-react";
import { useAppearance, type AppearanceMode } from "../../hooks/useAppearance";

const options: Array<{ mode: AppearanceMode; label: string; icon: typeof Sun }> = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Laptop }
];

export function ThemeSelector() {
  const appearance = useAppearance();
  return <div className="bw-theme-control" role="group" aria-label="Appearance">
    {options.map(({ mode, label, icon: Icon }) => <button key={mode} type="button" aria-label={`${label} appearance`} aria-pressed={appearance.mode === mode} onClick={() => appearance.setMode(mode)} className="bw-theme-option glass-control glass-control-segment"><Icon size={14} aria-hidden="true" /><span className="sr-only sm:not-sr-only sm:ml-1">{label}</span></button>)}
  </div>;
}
