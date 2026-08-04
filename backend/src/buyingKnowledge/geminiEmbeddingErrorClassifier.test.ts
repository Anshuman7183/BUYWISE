import { describe, expect, it } from "vitest";
import { classifyGeminiEmbeddingError } from "./geminiEmbeddingErrorClassifier";

describe("Gemini embedding error classification", () => {
  it.each([[400, "GEMINI_EMBEDDING_INVALID_REQUEST"], [401, "GEMINI_EMBEDDING_AUTHENTICATION_FAILED"], [403, "GEMINI_EMBEDDING_PERMISSION_DENIED"], [404, "GEMINI_EMBEDDING_MODEL_NOT_FOUND"], [429, "GEMINI_EMBEDDING_RATE_LIMITED"], [500, "GEMINI_EMBEDDING_UNAVAILABLE"], [503, "GEMINI_EMBEDDING_UNAVAILABLE"]] as const)("maps HTTP %s safely", (status, code) => { const result = classifyGeminiEmbeddingError({ status, message: "secret provider text", body: { key: "secret" } }); expect(result).toMatchObject({ safeCode: code, httpStatus: status, failureStage: "request" }); expect(String(result)).not.toContain("secret"); });
  it("classifies timeout, connection, and unknown failures without raw details", () => {
    expect(classifyGeminiEmbeddingError({ name: "TimeoutError", message: "private" }).safeCode).toBe("GEMINI_EMBEDDING_TIMEOUT"); expect(classifyGeminiEmbeddingError({ name: "FetchError", message: "private" }).safeCode).toBe("GEMINI_EMBEDDING_CONNECTION_FAILED"); const unknown = classifyGeminiEmbeddingError({ name: "UnknownSdkError", message: "private", headers: { authorization: "secret" }, stack: "secret", cause: "secret" }); expect(unknown.safeCode).toBe("GEMINI_EMBEDDING_REQUEST_FAILED"); expect(JSON.stringify(unknown)).not.toContain("private"); expect(JSON.stringify(unknown)).not.toContain("secret");
  });
});
