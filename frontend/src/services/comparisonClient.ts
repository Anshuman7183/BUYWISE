import axios from "axios";
import {
  ApiErrorSchema,
  ComparisonRequestSchema,
  ComparisonResponseSchema,
  type ComparisonRequest,
  type ComparisonResponse
} from "@buywise/contracts";
import API from "./api";
import { getMockComparison } from "./mockComparisonService";
import type { DataMode } from "./recommendationClient";

export type ComparisonClientErrorKind = "invalid-request" | "aborted" | "connection" | "malformed-response" | "server";

export class ComparisonClientError extends Error {
  readonly kind: ComparisonClientErrorKind;
  constructor(kind: ComparisonClientErrorKind, message: string, options?: { cause?: unknown }) {
    super(message);
    this.name = "ComparisonClientError";
    this.kind = kind;
    if (options?.cause !== undefined) (this as Error & { cause?: unknown }).cause = options.cause;
  }
}

export async function fetchComparison(request: ComparisonRequest, mode: DataMode, signal?: AbortSignal): Promise<ComparisonResponse> {
  const parsedRequest = ComparisonRequestSchema.safeParse(request);
  if (!parsedRequest.success) throw new ComparisonClientError("invalid-request", "Select between two and four products to compare.");
  if (mode === "mock") return getMockComparison(parsedRequest.data, signal);

  try {
    const response = await API.post("/api/comparisons", parsedRequest.data, { signal });
    const parsedResponse = ComparisonResponseSchema.safeParse(response.data);
    if (!parsedResponse.success) throw new ComparisonClientError("malformed-response", "The comparison response was malformed.");
    return parsedResponse.data;
  } catch (error) {
    if (axios.isCancel(error) || (error instanceof DOMException && error.name === "AbortError")) {
      throw new ComparisonClientError("aborted", "Comparison cancelled.", { cause: error });
    }
    if (error instanceof ComparisonClientError) throw error;
    if (axios.isAxiosError(error) && error.response) {
      const parsedError = ApiErrorSchema.safeParse(error.response.data);
      throw new ComparisonClientError(error.response.status >= 500 ? "server" : "invalid-request", parsedError.success ? parsedError.data.error.message : "The backend rejected this comparison.", { cause: error });
    }
    if (axios.isAxiosError(error)) throw new ComparisonClientError("connection", "The backend is unavailable.", { cause: error });
    throw new ComparisonClientError("server", "Unable to compare the selected products.", { cause: error });
  }
}
