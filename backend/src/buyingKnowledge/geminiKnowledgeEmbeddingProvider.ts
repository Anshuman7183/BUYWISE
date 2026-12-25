import { takeGeminiCall } from "../llm/geminiLimiter";
import { GoogleGenAI } from "@google/genai";
import { resolveKnowledgeEmbeddingConfiguration } from "../config/env";
import { BuyingKnowledgeError } from "./errors";
import { classifyGeminiEmbeddingError, GeminiKnowledgeEmbeddingError } from "./geminiEmbeddingErrorClassifier";
import type { KnowledgeEmbeddingIdentity, KnowledgeEmbeddingProvider, KnowledgeEmbeddingPurpose } from "./types";

export interface GeminiKnowledgeEmbeddingTransport { embedContent(request: Record<string, unknown>): Promise<{ embeddings?: Array<{ values?: number[] }> }>; }
export type GeminiKnowledgeEmbeddingTransportFactory = (apiKey: string) => GeminiKnowledgeEmbeddingTransport;
const defaultFactory: GeminiKnowledgeEmbeddingTransportFactory = (apiKey) => new GoogleGenAI({ apiKey }).models as unknown as GeminiKnowledgeEmbeddingTransport;

function normalizeVector(values: number[], dimensions: number): number[] {
  if (values.length !== dimensions || values.some((value) => !Number.isFinite(value))) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_OUTPUT_INVALID", null, "response_validation");
  const magnitude = Math.sqrt(values.reduce((sum, value) => sum + value * value, 0)); if (!Number.isFinite(magnitude) || magnitude <= 0) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_OUTPUT_INVALID", null, "response_validation");
  return values.map((value) => value / magnitude);
}

export class GeminiKnowledgeEmbeddingProvider implements KnowledgeEmbeddingProvider {
  readonly identity: KnowledgeEmbeddingIdentity & { purposeConfiguration: string };
  private transport?: GeminiKnowledgeEmbeddingTransport;
  constructor(private readonly config: { apiKey?: string | undefined; model?: string | undefined; dimensions?: number | undefined; timeoutMs?: number | undefined } = {}, private readonly factory: GeminiKnowledgeEmbeddingTransportFactory = defaultFactory) {
    this.identity = { provider: "gemini", model: config.model?.trim() || "gemini-embedding-001", dimensions: config.dimensions ?? 768, implementationVersion: "gemini-text-v1", purposeConfiguration: "retrieval_document-v1" };
  }
  private getTransport(): GeminiKnowledgeEmbeddingTransport {
    if (!this.config.apiKey?.trim()) throw new GeminiKnowledgeEmbeddingError("KNOWLEDGE_EMBEDDING_NOT_CONFIGURED", null, "configuration");
    if (!this.config.model?.trim() || !this.config.model.startsWith("gemini-embedding-")) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_INVALID_REQUEST", null, "configuration");
    const dimensions = this.config.dimensions ?? 0; if (!Number.isInteger(dimensions) || dimensions < 1 || dimensions > 2048) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_INVALID_REQUEST", null, "configuration");
    return this.transport ??= this.factory(this.config.apiKey);
  }
  async embed(texts: string[], options: { purpose: KnowledgeEmbeddingPurpose; signal?: AbortSignal }): Promise<number[][]> {
    if (texts.length === 0 || texts.length > 64 || texts.some((text) => !text.trim() || text.length > 4000)) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_INVALID_REQUEST", null, "request");
    if (options.signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const transport = this.getTransport(); const timeoutMs = this.config.timeoutMs ?? 15000; const taskType = options.purpose === "retrieval_document" ? "RETRIEVAL_DOCUMENT" : options.purpose === "retrieval_query" ? "RETRIEVAL_QUERY" : null; if (!taskType) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_INVALID_REQUEST", null, "request");
    let timer: ReturnType<typeof setTimeout> | undefined; let abortHandler: (() => void) | undefined;
    try {
      const request = { model: this.config.model, contents: texts, config: { taskType, outputDimensionality: this.config.dimensions, ...(options.signal ? { abortSignal: options.signal } : {}) } };
      if (!takeGeminiCall()) throw new Error("Gemini's per-minute limit is reached."); const responsePromise = transport.embedContent(request); const timeoutPromise = new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_TIMEOUT", null, "request")), timeoutMs); }); const abortPromise = options.signal ? new Promise<never>((_, reject) => { abortHandler = () => reject(new DOMException("Aborted", "AbortError")); if (options.signal!.aborted) abortHandler(); else options.signal!.addEventListener("abort", abortHandler, { once: true }); }) : null;
      const response = await Promise.race(abortPromise ? [responsePromise, timeoutPromise, abortPromise] : [responsePromise, timeoutPromise]); const embeddings = response.embeddings; if (!embeddings || embeddings.length !== texts.length) throw new GeminiKnowledgeEmbeddingError("GEMINI_EMBEDDING_OUTPUT_INVALID", null, "response_validation");
      return embeddings.map((embedding) => normalizeVector([...(embedding.values ?? [])], this.identity.dimensions));
    } catch (error) { if (error instanceof DOMException && error.name === "AbortError") throw error; if (error instanceof GeminiKnowledgeEmbeddingError || error instanceof BuyingKnowledgeError) throw error; throw classifyGeminiEmbeddingError(error); }
    finally { if (timer) clearTimeout(timer); if (abortHandler && options.signal) options.signal.removeEventListener("abort", abortHandler); }
  }
}

export function createGeminiKnowledgeEmbeddingProvider(): GeminiKnowledgeEmbeddingProvider {
  const configuration = resolveKnowledgeEmbeddingConfiguration(); const key = process.env.GEMINI_API_KEY; return new GeminiKnowledgeEmbeddingProvider({ ...(key === undefined ? {} : { apiKey: key }), model: configuration.embeddingModel, dimensions: configuration.embeddingDimensions, timeoutMs: configuration.embeddingTimeoutMs });
}
