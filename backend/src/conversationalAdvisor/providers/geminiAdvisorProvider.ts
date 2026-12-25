import { takeGeminiCall } from "../../llm/geminiLimiter";
import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env";
import { LLMProviderError } from "../../llm/errors";
import { validateGroundedAdvisorReply } from "../schemas";
import { buildAdvisorPrompt } from "../advisorPrompt";
import type { ConversationalAdvisorContext, ConversationalAdvisorProvider, ConversationalAdvisorReply } from "../types";

export interface GeminiAdvisorTransport { generateContent(request: Record<string, unknown>): Promise<{ text?: string }>; }
export type GeminiAdvisorFactory = (apiKey: string) => GeminiAdvisorTransport;
const defaultFactory: GeminiAdvisorFactory = (apiKey) => new GoogleGenAI({ apiKey }).models as unknown as GeminiAdvisorTransport;
const responseSchema = { type: "OBJECT", properties: { answer: { type: "STRING" }, referencedProductIds: { type: "ARRAY", items: { type: "STRING" } }, referencedKnowledgeIds: { type: "ARRAY", items: { type: "STRING" } }, nextAction: { type: "STRING", enum: ["none", "new_search", "compare_selected"] }, suggestedQuery: { type: "STRING", nullable: true } }, required: ["answer", "referencedProductIds", "referencedKnowledgeIds", "nextAction", "suggestedQuery"] };

export class GeminiAdvisorProvider implements ConversationalAdvisorProvider {
  readonly name = "gemini";
  private transport?: GeminiAdvisorTransport;
  constructor(private readonly config: { apiKey?: string; model?: string; timeoutMs?: number } = {}, private readonly factory: GeminiAdvisorFactory = defaultFactory) {}
  async generateReply(context: ConversationalAdvisorContext, userMessage: string, options: { signal?: AbortSignal } = {}): Promise<ConversationalAdvisorReply> {
    if (!this.config.apiKey?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini API key is not configured.");
    if (!this.config.model?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "gemini", "Gemini model is not configured.");
    this.transport ??= this.factory(this.config.apiKey);
    try {
      if (!takeGeminiCall()) throw new Error("Gemini's per-minute limit is reached."); const result = await Promise.race([this.transport.generateContent({ model: this.config.model, contents: buildAdvisorPrompt(context, userMessage), config: { responseMimeType: "application/json", responseSchema, temperature: 0.1, ...(options.signal ? { signal: options.signal } : {}) } }), new Promise<never>((_, reject) => setTimeout(() => reject(new LLMProviderError("LLM_TIMEOUT", "gemini", "Gemini advisor timed out.")), this.config.timeoutMs ?? 15000))]);
      if (!result.text) throw new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "Gemini returned no advisor reply.");
      return validateGroundedAdvisorReply(JSON.parse(result.text), context);
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", "gemini", "Gemini returned malformed advisor output.");
      throw new LLMProviderError("LLM_REQUEST_FAILED", "gemini", "Gemini advisor request failed.");
    }
  }
}
