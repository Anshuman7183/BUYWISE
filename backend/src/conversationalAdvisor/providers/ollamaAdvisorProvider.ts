import axios, { type AxiosInstance } from "axios";
import { env } from "../../config/env";
import { LLMProviderError } from "../../llm/errors";
import { validateGroundedAdvisorReply } from "../schemas";
import { buildAdvisorPrompt } from "../advisorPrompt";
import type { ConversationalAdvisorContext, ConversationalAdvisorProvider, ConversationalAdvisorReply } from "../types";

export interface OllamaAdvisorTransport { generate(request: { model: string; prompt: string; format: "json"; stream: false; signal?: AbortSignal }): Promise<{ response?: unknown }>; }
const defaultTransport = (client: AxiosInstance): OllamaAdvisorTransport => ({ async generate(request) { const response = await client.post("/api/generate", request, request.signal ? { signal: request.signal } : undefined); return { response: response.data?.response }; } });

export class OllamaAdvisorProvider implements ConversationalAdvisorProvider {
  readonly name = "ollama";
  private readonly transport: OllamaAdvisorTransport;
  constructor(private readonly config: { baseUrl?: string; model?: string; timeoutMs?: number } = {}, transport?: OllamaAdvisorTransport) { this.transport = transport ?? defaultTransport(axios.create({ baseURL: config.baseUrl ?? env.OLLAMA_BASE_URL, timeout: config.timeoutMs ?? 15000 })); }
  async generateReply(context: ConversationalAdvisorContext, userMessage: string, options: { signal?: AbortSignal } = {}) {
    const model = this.config.model?.trim();
    if (!model) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "ollama", "Ollama model is not configured.");
    try {
      const result = await this.transport.generate({ model, prompt: buildAdvisorPrompt(context, userMessage), format: "json", stream: false, ...(options.signal ? { signal: options.signal } : {}) });
      const value = typeof result.response === "string" ? JSON.parse(result.response) : result.response;
      return validateGroundedAdvisorReply(value, context);
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", "ollama", "Ollama returned malformed advisor output.");
      if (axios.isAxiosError(error) && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")) throw new LLMProviderError("LLM_TIMEOUT", "ollama", "Ollama advisor timed out.");
      if (axios.isAxiosError(error) && !error.response) throw new LLMProviderError("LLM_UNAVAILABLE", "ollama", "Ollama is unavailable.");
      throw new LLMProviderError("LLM_REQUEST_FAILED", "ollama", "Ollama advisor request failed.");
    }
  }
}
