import axios from "axios";
import { AdvisorRequestSchema, AdvisorResponseSchema, ApiErrorSchema, type AdvisorRequest, type AdvisorResponse } from "@buywise/contracts";
import API from "./api";
import { getMockAdvisor } from "./mockAdvisorService";
import type { DataMode } from "./recommendationClient";

export type AdvisorClientErrorKind = "invalid-request" | "aborted" | "connection" | "malformed-response" | "server";
export class AdvisorClientError extends Error { readonly kind: AdvisorClientErrorKind; constructor(kind: AdvisorClientErrorKind, message: string, options?: { cause?: unknown }) { super(message); this.name = "AdvisorClientError"; this.kind = kind; if (options?.cause !== undefined) (this as Error & { cause?: unknown }).cause = options.cause; } }
export async function fetchAdvisor(request: AdvisorRequest, mode: DataMode, signal?: AbortSignal): Promise<AdvisorResponse> {
  const parsed = AdvisorRequestSchema.safeParse(request);
  if (!parsed.success) throw new AdvisorClientError("invalid-request", "The advisor context is invalid.");
  if (mode === "mock") return getMockAdvisor(parsed.data, signal);
  try {
    const response = await API.post("/api/advisor", parsed.data, { signal });
    const result = AdvisorResponseSchema.safeParse(response.data);
    if (!result.success) throw new AdvisorClientError("malformed-response", "The advisor response was malformed.");
    return result.data;
  } catch (error) {
    if (axios.isCancel(error) || (error instanceof DOMException && error.name === "AbortError")) throw new AdvisorClientError("aborted", "Advisor request cancelled.", { cause: error });
    if (error instanceof AdvisorClientError) throw error;
    if (axios.isAxiosError(error) && error.response) { const parsedError = ApiErrorSchema.safeParse(error.response.data); throw new AdvisorClientError(error.response.status >= 500 ? "server" : "invalid-request", parsedError.success ? parsedError.data.error.message : "The backend rejected the advisor request.", { cause: error }); }
    if (axios.isAxiosError(error)) throw new AdvisorClientError("connection", "The backend is unavailable.", { cause: error });
    throw new AdvisorClientError("server", "Unable to reach the shopping advisor.", { cause: error });
  }
}
