import type { LLMProviderName } from "./types";
export type LLMErrorCode = "LLM_CONFIGURATION_ERROR" | "LLM_TIMEOUT" | "LLM_UNAVAILABLE" | "LLM_INVALID_RESPONSE" | "LLM_REQUEST_FAILED";
export class LLMProviderError extends Error {
  readonly code: LLMErrorCode;
  readonly provider: LLMProviderName;
  readonly cause?: unknown;
  constructor(code: LLMErrorCode, provider: LLMProviderName, message: string, cause?: unknown) {
    super(message); this.name = "LLMProviderError"; this.code = code; this.provider = provider; this.cause = cause;
  }
}
