import { takeGeminiCall } from "../../llm/geminiLimiter";
import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env";
import { LLMProviderError } from "../../llm/errors";
import { validateGroundedExplanation } from "../schemas";
import { buildExplanationPrompt } from "../explanationPrompt";
import type { RecommendationExplanationContext, RecommendationExplanationProvider } from "../types";

export interface GeminiExplanationTransport { generateContent(request: Record<string, unknown>): Promise<{ text?: string }>; }
export type GeminiExplanationFactory = (apiKey: string) => GeminiExplanationTransport;
const defaultFactory: GeminiExplanationFactory = (apiKey) => new GoogleGenAI({ apiKey }).models as unknown as GeminiExplanationTransport;
const responseSchema = { type: "OBJECT", properties: { overview: { type: "STRING" }, products: { type: "ARRAY", items: { type: "OBJECT", properties: { productId: { type: "STRING" }, summary: { type: "STRING" }, strengths: { type: "ARRAY", items: { type: "STRING" } }, tradeoffs: { type: "ARRAY", items: { type: "STRING" } } }, required: ["productId", "summary", "strengths", "tradeoffs"] } } }, required: ["overview", "products"] };

export class GeminiExplanationProvider implements RecommendationExplanationProvider {
  readonly name = "gemini";
  private transport?: GeminiExplanationTransport;
  constructor(private readonly config: { apiKey?: string; model?: string; timeoutMs?: number } = {}, private readonly factory: GeminiExplanationFactory = defaultFactory) {}
  async generateExplanation(context: RecommendationExplanationContext, options: { signal?: AbortSignal } = {}) {
    if (!this.config.apiKey?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini API key is not configured.");
    if (!this.config.model?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini model is not configured.");
    this.transport ??= this.factory(this.config.apiKey);
    try {
      if (!takeGeminiCall()) throw new Error("Gemini's per-minute limit is reached."); const result = await Promise.race([this.transport.generateContent({ model: this.config.model, contents: buildExplanationPrompt(context), config: { responseMimeType: "application/json", responseSchema, temperature: 0.1, ...(options.signal ? { signal: options.signal } : {}) } }), new Promise<never>((_, reject) => setTimeout(() => reject(new LLMProviderError("LLM_TIMEOUT", "gemini", "Gemini explanation timed out.")), this.config.timeoutMs ?? 15000))]);
      if (!result.text) throw new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "Gemini returned no explanation.");
      return validateGroundedExplanation(JSON.parse(result.text), context);
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "Gemini returned malformed explanation.");
      throw new LLMProviderError("LLM_REQUEST_FAILED", "gemini", "Gemini explanation request failed.");
    }
  }
}
