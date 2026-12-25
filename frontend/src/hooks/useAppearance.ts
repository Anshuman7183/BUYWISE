import { useEffect, useState } from "react";

export type AppearanceMode = "light" | "dark" | "system";
export const APPEARANCE_STORAGE_KEY = "buywise-appearance";

function isAppearanceMode(value: string | null): value is AppearanceMode {
  return value === "light" || value === "dark" || value === "system";
}

export function readAppearancePreference(storage: Pick<Storage, "getItem"> = localStorage): AppearanceMode {
  const saved = storage.getItem(APPEARANCE_STORAGE_KEY);
  return isAppearanceMode(saved) ? saved : "system";
}

export function resolvedAppearance(mode: AppearanceMode, prefersDark: boolean): "light" | "dark" {
  return mode === "system" ? (prefersDark ? "dark" : "light") : mode;
}

export function applyAppearance(mode: AppearanceMode, prefersDark: boolean): void {
  document.documentElement.dataset.theme = resolvedAppearance(mode, prefersDark);
  document.documentElement.dataset.appearance = mode;
}

export function applyInitialAppearance(): void {
  const query = window.matchMedia("(prefers-color-scheme: dark)");
  applyAppearance(readAppearancePreference(), query.matches);
}

export function useAppearance() {
  const [mode, setMode] = useState<AppearanceMode>(() => readAppearancePreference());
  const [prefersDark, setPrefersDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);

  useEffect(() => {
    const query = window.matchMedia("(prefers-color-scheme: dark)");
    const update = () => { applyAppearance(mode, query.matches); setPrefersDark(query.matches); };
    applyAppearance(mode, query.matches);
    localStorage.setItem(APPEARANCE_STORAGE_KEY, mode);
    if (mode === "system") query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [mode]);

  return { mode, resolved: resolvedAppearance(mode, prefersDark), setMode } as const;
}
