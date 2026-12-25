type FrontendEnvironment = {
  VITE_DATA_MODE?: string;
  VITE_BACKEND_URL?: string;
};

export function resolveFrontendRuntime(values: FrontendEnvironment, isProduction: boolean) {
  const mode = values.VITE_DATA_MODE === "api" ? "api" : "mock";
  const rawBackendUrl = values.VITE_BACKEND_URL?.trim();
  if (!rawBackendUrl) {
    if (isProduction && mode === "api") throw new Error("VITE_BACKEND_URL is required for production API mode.");
    const host = typeof window === "undefined" ? "localhost" : (window.location.hostname || "127.0.0.1");
    return { dataMode: mode, backendUrl: `http://${host}:5000` } as const;
  }
  let parsed: URL;
  try { parsed = new URL(rawBackendUrl); } catch { throw new Error("VITE_BACKEND_URL must be an HTTP(S) URL."); }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error("VITE_BACKEND_URL must be an HTTP(S) URL.");
  return { dataMode: mode, backendUrl: parsed.origin } as const;
}

/** True unless the site is built to show a live catalog (VITE_PRODUCT_DATA=live). */
export const sampleProducts = import.meta.env.VITE_PRODUCT_DATA !== "live";

export const frontendRuntime = resolveFrontendRuntime({
  VITE_DATA_MODE: import.meta.env.VITE_DATA_MODE,
  VITE_BACKEND_URL: import.meta.env.VITE_BACKEND_URL
}, import.meta.env.PROD);
