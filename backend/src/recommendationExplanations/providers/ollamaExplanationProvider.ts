import axios, { type AxiosInstance } from "axios";
import { env } from "../../config/env";
import { LLMProviderError } from "../../llm/errors";
import { validateGroundedExplanation } from "../schemas";
import { buildExplanationPrompt } from "../explanationPrompt";
import type { RecommendationExplanationContext, RecommendationExplanationProvider } from "../types";

export interface OllamaExplanationTransport { generate(request: { model: string; prompt: string; format: "json"; stream: false; signal?: AbortSignal }): Promise<{ response?: unknown }>; }
const defaultTransport = (client: AxiosInstance): OllamaExplanationTransport => ({ async generate(request) { const response = await client.post("/api/generate", request, request.signal ? { signal: request.signal } : undefined); return { response: response.data?.response }; } });

export class OllamaExplanationProvider implements RecommendationExplanationProvider {
  readonly name = "ollama";
  private readonly transport: OllamaExplanationTransport;
  constructor(private readonly config: { baseUrl?: string; model?: string; timeoutMs?: number } = {}, transport?: OllamaExplanationTransport) { this.transport = transport ?? defaultTransport(axios.create({ baseURL: config.baseUrl ?? env.OLLAMA_BASE_URL, timeout: config.timeoutMs ?? 15000 })); }
  async generateExplanation(context: RecommendationExplanationContext, options: { signal?: AbortSignal } = {}) {
    const model = this.config.model?.trim();
    if (!model) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "ollama", "Ollama model is not configured.");
    try {
      const result = await this.transport.generate({ model, prompt: buildExplanationPrompt(context), format: "json", stream: false, ...(options.signal ? { signal: options.signal } : {}) });
      const value = typeof result.response === "string" ? JSON.parse(result.response) : result.response;
      return validateGroundedExplanation(value, context);
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", "ollama", "Ollama returned malformed explanation.");
      if (axios.isAxiosError(error) && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")) throw new LLMProviderError("LLM_TIMEOUT", "ollama", "Ollama explanation timed out.");
      if (axios.isAxiosError(error) && !error.response) throw new LLMProviderError("LLM_UNAVAILABLE", "ollama", "Ollama is unavailable.");
      throw new LLMProviderError("LLM_REQUEST_FAILED", "ollama", "Ollama explanation request failed.");
    }
  }
}
