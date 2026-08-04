export type NetworkFailureCode =
  | "DNS_NOT_FOUND" | "DNS_TEMPORARY_FAILURE" | "CONNECTION_REFUSED" | "CONNECTION_RESET"
  | "CONNECTION_TIMEOUT" | "TLS_CERTIFICATE_ERROR" | "TLS_HANDSHAKE_ERROR"
  | "PROXY_CONNECTION_FAILED" | "NETWORK_UNREACHABLE" | "EXECUTION_ENVIRONMENT_BLOCKED"
  | "UNKNOWN_NETWORK_ERROR";

export function classifyNetworkFailure(error: unknown): NetworkFailureCode {
  const value = error as { code?: unknown; errno?: unknown; message?: unknown } | null | undefined;
  const code = typeof value?.code === "string" ? value.code.toUpperCase() : "";
  const message = typeof value?.message === "string" ? value.message.toLowerCase() : "";
  if (code === "ENOTFOUND") return "DNS_NOT_FOUND";
  if (code === "EAI_AGAIN") return "DNS_TEMPORARY_FAILURE";
  if (code === "ECONNREFUSED") return "CONNECTION_REFUSED";
  if (code === "ECONNRESET") return "CONNECTION_RESET";
  if (code === "ETIMEDOUT" || code === "ECONNABORTED") return "CONNECTION_TIMEOUT";
  if (["CERT_HAS_EXPIRED", "ERR_TLS_CERT_ALTNAME_INVALID", "UNABLE_TO_VERIFY_LEAF_SIGNATURE"].includes(code)) return "TLS_CERTIFICATE_ERROR";
  if (code.startsWith("ERR_TLS") || code === "EPROTO") return "TLS_HANDSHAKE_ERROR";
  if (code === "EPROXY" || message.includes("proxy")) return "PROXY_CONNECTION_FAILED";
  if (["ENETUNREACH", "EHOSTUNREACH"].includes(code)) return "NETWORK_UNREACHABLE";
  return "UNKNOWN_NETWORK_ERROR";
}
