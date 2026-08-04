export type AdvisorMemoryErrorCode =
  | "ADVISOR_MEMORY_NOT_CONFIGURED"
  | "ADVISOR_MEMORY_UNAVAILABLE"
  | "ADVISOR_MEMORY_TIMEOUT"
  | "ADVISOR_MEMORY_INVALID_RECORD"
  | "ADVISOR_MEMORY_CONTEXT_MISMATCH"
  | "ADVISOR_MEMORY_REQUEST_FAILED";

export class AdvisorMemoryError extends Error {
  readonly code: AdvisorMemoryErrorCode;

  constructor(code: AdvisorMemoryErrorCode) {
    super(code);
    this.name = "AdvisorMemoryError";
    this.code = code;
  }
}

export function classifyAdvisorMemoryError(error: unknown): AdvisorMemoryError {
  if (error instanceof AdvisorMemoryError) return error;
  const code = typeof error === "object" && error !== null && "code" in error ? String((error as { code?: unknown }).code) : "";
  if (code === "REDIS_URL_NOT_CONFIGURED") return new AdvisorMemoryError("ADVISOR_MEMORY_NOT_CONFIGURED");
  if (code === "ETIMEDOUT" || code === "TIMEOUT") return new AdvisorMemoryError("ADVISOR_MEMORY_TIMEOUT");
  return new AdvisorMemoryError("ADVISOR_MEMORY_UNAVAILABLE");
}
