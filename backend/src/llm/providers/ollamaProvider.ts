import axios, { type AxiosInstance } from "axios";
import { ParsedRequirementsSchema, type ParsedRequirements } from "@buywise/contracts";
import { LLMProviderError } from "../errors";
import { buildRequirementPrompt } from "../requirementPrompt";
import type { LLMProvider } from "../types";

export interface OllamaTransport {
  generate(request: { model: string; prompt: string; format: "json"; stream: false; signal?: AbortSignal }): Promise<{ response?: unknown }>;
}
const axiosTransport = (client: AxiosInstance): OllamaTransport => ({
  async generate(request) { const response = await client.post("/api/generate", request, request.signal ? { signal: request.signal } : undefined); return { response: response.data?.response }; }
});

export class OllamaLLMProvider implements LLMProvider {
  readonly name = "ollama" as const;
  private readonly transport: OllamaTransport;
  constructor(private readonly config: { baseUrl?: string | undefined; model?: string | undefined; timeoutMs?: number | undefined } = {}, transport?: OllamaTransport) {
    this.transport = transport ?? axiosTransport(axios.create({ baseURL: config.baseUrl ?? "http://localhost:11434", timeout: config.timeoutMs ?? 15000 }));
  }
  async parseRequirements(query: string, options: { signal?: AbortSignal } = {}): Promise<ParsedRequirements> {
    const model = this.config.model?.trim();
    if (!model) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", this.name, "Ollama model is not configured.");
    try {
      const request = { model, prompt: buildRequirementPrompt(query), format: "json" as const, stream: false as const, ...(options.signal ? { signal: options.signal } : {}) };
      const result = await this.transport.generate(request);
      const parsed = typeof result.response === "string" ? JSON.parse(result.response) : result.response;
      const validated = ParsedRequirementsSchema.safeParse(parsed);
      if (!validated.success) throw new LLMProviderError("LLM_INVALID_RESPONSE", this.name, "Ollama returned invalid requirement data.", validated.error);
      return validated.data;
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", this.name, "Ollama returned malformed JSON.", error);
      if (axios.isAxiosError(error) && (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT")) throw new LLMProviderError("LLM_TIMEOUT", this.name, "Ollama request timed out.", error);
      if (axios.isAxiosError(error) && !error.response) throw new LLMProviderError("LLM_UNAVAILABLE", this.name, "Ollama is unavailable.", error);
      throw new LLMProviderError("LLM_REQUEST_FAILED", this.name, "Ollama request failed.", error);
    }
  }
}
