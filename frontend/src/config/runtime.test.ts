import { describe, expect, it } from "vitest";
import { resolveFrontendRuntime } from "./runtime";

describe("frontend runtime configuration", () => {
  it("uses the local development API default", () => {
    expect(resolveFrontendRuntime({ VITE_DATA_MODE: "api" }, false)).toEqual({ dataMode: "api", backendUrl: "http://localhost:5000" });
  });

  it("requires an explicit API URL for production", () => {
    expect(() => resolveFrontendRuntime({ VITE_DATA_MODE: "api" }, true)).toThrow("VITE_BACKEND_URL is required");
  });

  it("normalizes valid HTTP(S) URLs and rejects other protocols", () => {
    expect(resolveFrontendRuntime({ VITE_DATA_MODE: "api", VITE_BACKEND_URL: "https://api.example.test/" }, true).backendUrl).toBe("https://api.example.test");
    expect(() => resolveFrontendRuntime({ VITE_DATA_MODE: "api", VITE_BACKEND_URL: "ftp://api.example.test" }, true)).toThrow("HTTP(S)");
  });
});
