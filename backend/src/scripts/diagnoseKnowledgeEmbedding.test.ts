import { afterEach, describe, expect, it, vi } from "vitest";
import { runKnowledgeEmbeddingDiagnostic } from "./diagnoseKnowledgeEmbedding";

describe("knowledge embedding diagnostic", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("stops safely before filesystem or network work when Gemini is not selected", async () => {
    vi.stubEnv("KNOWLEDGE_EMBEDDING_PROVIDER", "none"); const result = await runKnowledgeEmbeddingDiagnostic(); expect(result.finalClassification).toBe("GEMINI_EMBEDDING_REQUEST_FAILED"); expect(result.externalRequests).toBe(0); expect(result.minimal.attempted).toBe(false); expect(result.query.attempted).toBe(false);
  });
});
