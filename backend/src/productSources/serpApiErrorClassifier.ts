export type SerpApiFailureCode =
  | "SERPAPI_KEY_NOT_CONFIGURED" | "SERPAPI_UNAUTHORIZED" | "SERPAPI_FORBIDDEN"
  | "SERPAPI_QUOTA_EXHAUSTED" | "SERPAPI_RATE_LIMITED" | "SERPAPI_INVALID_REQUEST"
  | "SERPAPI_PROVIDER_ERROR" | "SERPAPI_NETWORK_ERROR" | "SERPAPI_TIMEOUT"
  | "SERPAPI_CANCELLED" | "SERPAPI_INVALID_RESPONSE" | "SERPAPI_UNKNOWN_ERROR";

export type SerpApiFailureInput = {
  httpStatus?: number;
  providerError?: unknown;
  metadataStatus?: unknown;
  error?: unknown;
};

const safeText = (value: unknown): string => typeof value === "string" ? value.toLowerCase() : "";

export function classifySerpApiFailure(input: SerpApiFailureInput): SerpApiFailureCode {
  const status = input.httpStatus;
  const providerText = safeText(input.providerError);
  const metadata = safeText(input.metadataStatus);
  const error = input.error as { code?: unknown; response?: { status?: unknown } } | null | undefined;
  const errorCode = safeText(error?.code);
  const responseStatus = typeof error?.response?.status === "number" ? error.response.status : undefined;
  const effectiveStatus = status ?? responseStatus;

  if (providerText || metadata === "error") {
    if (effectiveStatus === 401) return "SERPAPI_UNAUTHORIZED";
    if (effectiveStatus === 403) return "SERPAPI_FORBIDDEN";
    if (effectiveStatus === 429) return providerText.includes("quota") || providerText.includes("limit exceeded") ? "SERPAPI_QUOTA_EXHAUSTED" : "SERPAPI_RATE_LIMITED";
    if (effectiveStatus === 400) return "SERPAPI_INVALID_REQUEST";
    if (effectiveStatus !== undefined && effectiveStatus >= 500) return "SERPAPI_PROVIDER_ERROR";
    return "SERPAPI_PROVIDER_ERROR";
  }
  if (effectiveStatus === 400) return "SERPAPI_INVALID_REQUEST";
  if (effectiveStatus === 401) return "SERPAPI_UNAUTHORIZED";
  if (effectiveStatus === 403) return "SERPAPI_FORBIDDEN";
  if (effectiveStatus === 429) return "SERPAPI_RATE_LIMITED";
  if (effectiveStatus !== undefined && effectiveStatus >= 500) return "SERPAPI_PROVIDER_ERROR";
  if (errorCode === "econnaborted" || errorCode === "etimedout") return "SERPAPI_TIMEOUT";
  if (errorCode === "err_canceled" || errorCode === "err_aborted" || errorCode === "abort_err") return "SERPAPI_CANCELLED";
  if (input.error) return "SERPAPI_NETWORK_ERROR";
  return "SERPAPI_INVALID_RESPONSE";
}

export function warningForSerpApiFailure(code: SerpApiFailureCode, source: string): string {
  const messages: Record<SerpApiFailureCode, string> = {
    SERPAPI_KEY_NOT_CONFIGURED: "SerpAPI is not configured.",
    SERPAPI_UNAUTHORIZED: "SerpAPI authentication failed.",
    SERPAPI_FORBIDDEN: "SerpAPI access is not permitted for this account.",
    SERPAPI_QUOTA_EXHAUSTED: "SerpAPI search quota is exhausted.",
    SERPAPI_RATE_LIMITED: "SerpAPI request limit was reached.",
    SERPAPI_INVALID_REQUEST: "The product source request was rejected.",
    SERPAPI_PROVIDER_ERROR: "The product source provider encountered an error.",
    SERPAPI_NETWORK_ERROR: "The product source could not be reached.",
    SERPAPI_TIMEOUT: "The product source request timed out.",
    SERPAPI_CANCELLED: "The product source request was cancelled.",
    SERPAPI_INVALID_RESPONSE: "The product source returned an invalid response.",
    SERPAPI_UNKNOWN_ERROR: "The product source request failed."
  };
  return `${source}: ${messages[code]}`;
}
