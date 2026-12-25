import axios from "axios";
import {
  ApiErrorSchema,
  RecommendationRequestSchema,
  RecommendationResponseSchema,
  type RecommendationResponse
} from "@buywise/contracts";
import API from "./api";
import { frontendRuntime } from "../config/runtime";
import { getMockRecommendation } from "./mockRecommendationService";

export type DataMode = "mock" | "api";

export type RecommendationClientErrorKind = "invalid-request" | "connection" | "aborted" | "malformed-response" | "limit" | "server";

export class RecommendationClientError extends Error {
  readonly kind: RecommendationClientErrorKind;
  constructor(kind: RecommendationClientErrorKind, message: string, options?: { cause?: unknown }) {
    super(message);
    this.kind = kind;
    if (options?.cause !== undefined) (this as Error & { cause?: unknown }).cause = options.cause;
    this.name = "RecommendationClientError";
  }
}

export function getDataMode(): DataMode { return frontendRuntime.dataMode; }

export async function fetchRecommendation(
  query: string,
  mode: DataMode,
  signal?: AbortSignal
): Promise<RecommendationResponse> {
  const parsedRequest = RecommendationRequestSchema.safeParse({ query });
  if (!parsedRequest.success) throw new RecommendationClientError("invalid-request", "Enter a shopping request to continue.");

  if (mode === "mock") {
    return getMockRecommendation(parsedRequest.data.query, signal);
  }

  try {
    const response = await API.post(
      "/api/recommendations",
      parsedRequest.data,
      { signal }
    );
    const parsedResponse = RecommendationResponseSchema.safeParse(response.data);

    if (!parsedResponse.success) {
      throw new RecommendationClientError("malformed-response", "The recommendation response was malformed.");
    }

    return parsedResponse.data;
  } catch (error) {
    if (axios.isCancel(error) || (error instanceof DOMException && error.name === "AbortError")) {
      throw new RecommendationClientError("aborted", "Request cancelled.", { cause: error });
    }
    if (error instanceof RecommendationClientError) throw error;
    if (axios.isAxiosError(error) && error.response) {
      const kind = error.response.status === 429 ? "limit" : error.response.status >= 500 ? "server" : "invalid-request";
      const parsedError = ApiErrorSchema.safeParse(error.response.data);
      if (parsedError.success) {
        throw new RecommendationClientError(kind, parsedError.data.error.message, { cause: error });
      }
      throw new RecommendationClientError(kind, "The backend rejected this request.", { cause: error });
    }
    if (axios.isAxiosError(error)) throw new RecommendationClientError("connection", "The backend is unavailable.", { cause: error });
    throw new RecommendationClientError("server", "Unable to load recommendations.", { cause: error });
  }
}
