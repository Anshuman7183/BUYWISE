import { BuyingKnowledgeError } from "./errors";

export type GeminiEmbeddingFailureCode =
  | "GEMINI_EMBEDDING_INVALID_REQUEST"
  | "GEMINI_EMBEDDING_AUTHENTICATION_FAILED"
  | "GEMINI_EMBEDDING_PERMISSION_DENIED"
  | "GEMINI_EMBEDDING_MODEL_NOT_FOUND"
  | "GEMINI_EMBEDDING_RATE_LIMITED"
  | "GEMINI_EMBEDDING_TIMEOUT"
  | "GEMINI_EMBEDDING_CONNECTION_FAILED"
  | "GEMINI_EMBEDDING_UNAVAILABLE"
  | "GEMINI_EMBEDDING_REQUEST_FAILED"
  | "GEMINI_EMBEDDING_OUTPUT_INVALID"
  | "KNOWLEDGE_EMBEDDING_NOT_CONFIGURED";

export type GeminiEmbeddingFailureStage = "configuration" | "request" | "response_validation";

export class GeminiKnowledgeEmbeddingError extends BuyingKnowledgeError {
  constructor(readonly safeCode: GeminiEmbeddingFailureCode, readonly httpStatus: number | null, readonly failureStage: GeminiEmbeddingFailureStage) { super(safeCode); this.name = "GeminiKnowledgeEmbeddingError"; }
}

function safeStatus(error: unknown): number | null {
  if (!error || typeof error !== "object") return null; const value = error as { status?: unknown; statusCode?: unknown };
  for (const candidate of [value.status, value.statusCode]) { const numeric = typeof candidate === "number" ? candidate : typeof candidate === "string" && /^\d{3}$/.test(candidate) ? Number(candidate) : null; if (numeric && numeric >= 100 && numeric <= 599) return numeric; }
  return null;
}

export function classifyGeminiEmbeddingError(error: unknown): GeminiKnowledgeEmbeddingError {
  if (error instanceof GeminiKnowledgeEmbeddingError) return error;
  const status = safeStatus(error); const name = error && typeof error === "object" && typeof (error as { name?: unknown }).name === "string" ? (error as { name: string }).name : "";
  if (status === 400) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_INVALID_REQUEST", status, "request");
  if (status === 401) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_AUTHENTICATION_FAILED", status, "request");
  if (status === 403) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_PERMISSION_DENIED", status, "request");
  if (status === 404) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_MODEL_NOT_FOUND", status, "request");
  if (status === 408 || status === 504) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_TIMEOUT", status, "request");
  if (status === 429) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_RATE_LIMITED", status, "request");
  if (status !== null && status >= 500) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_UNAVAILABLE", status, "request");
  if (/timeout|deadline/i.test(name)) return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_TIMEOUT", null, "request");
  if (/fetch|network|connection|socket/i.test(name) || name === "TypeError") return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_CONNECTION_FAILED", null, "request");
  return new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_REQUEST_FAILED", status, "request");
}
