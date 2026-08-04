import { LLMProviderError } from "./errors";

export type GeminiDiagnosticFailureCode =
  | "GEMINI_KEY_NOT_CONFIGURED"
  | "GEMINI_MODEL_NOT_CONFIGURED"
  | "GEMINI_UNAUTHORIZED"
  | "GEMINI_FORBIDDEN"
  | "GEMINI_MODEL_NOT_FOUND"
  | "GEMINI_RATE_LIMITED"
  | "GEMINI_QUOTA_EXHAUSTED"
  | "GEMINI_PROVIDER_UNAVAILABLE"
  | "GEMINI_NETWORK_ERROR"
  | "GEMINI_TIMEOUT"
  | "GEMINI_CANCELLED"
  | "GEMINI_INVALID_RESPONSE"
  | "GEMINI_UNKNOWN_ERROR";

function statusOf(error: unknown): number | null {
  if (!error || typeof error !== "object") return null;
  const value = error as { status?: unknown; statusCode?: unknown; httpStatus?: unknown; code?: unknown };
  for (const candidate of [value.status, value.statusCode, value.httpStatus]) if (typeof candidate === "number") return candidate;
  return null;
}

export function classifyGeminiDiagnosticFailure(error: unknown): GeminiDiagnosticFailureCode {
  if (error instanceof LLMProviderError) {
    if (error.code === "LLM_CONFIGURATION_ERROR") return error.message.toLowerCase().includes("model") ? "GEMINI_MODEL_NOT_CONFIGURED" : "GEMINI_KEY_NOT_CONFIGURED";
    if (error.code === "LLM_TIMEOUT") return "GEMINI_TIMEOUT";
    if (error.code === "LLM_INVALID_RESPONSE") return "GEMINI_INVALID_RESPONSE";
  }
  if (error && typeof error === "object") {
    const value = error as { code?: unknown; name?: unknown; message?: unknown };
    const code = typeof value.code === "string" ? value.code.toUpperCase() : "";
    const message = typeof value.message === "string" ? value.message.toLowerCase() : "";
    if (code === "ABORT_ERR" || code === "ERR_CANCELED" || code === "CANCELLED" || message.includes("cancel")) return "GEMINI_CANCELLED";
    if (code === "ETIMEDOUT" || code === "DEADLINE_EXCEEDED" || message.includes("timeout") || message.includes("deadline exceeded")) return "GEMINI_TIMEOUT";
    const status = statusOf(error);
    if (status === 401) return "GEMINI_UNAUTHORIZED";
    if (status === 403) return "GEMINI_FORBIDDEN";
    if (status === 404 || code === "MODEL_NOT_FOUND" || message.includes("model not found")) return "GEMINI_MODEL_NOT_FOUND";
    if (status === 429) return message.includes("quota") ? "GEMINI_QUOTA_EXHAUSTED" : "GEMINI_RATE_LIMITED";
    if (status === 500 || status === 503) return "GEMINI_PROVIDER_UNAVAILABLE";
    if (code === "ENOTFOUND" || code === "ECONNREFUSED" || code === "ECONNRESET" || code === "ENETUNREACH") return "GEMINI_NETWORK_ERROR";
    if (value.name === "SyntaxError") return "GEMINI_INVALID_RESPONSE";
  }
  return "GEMINI_UNKNOWN_ERROR";
}
