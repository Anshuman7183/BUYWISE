import { GoogleGenAI } from "@google/genai";
import { ParsedRequirementsSchema, type ParsedRequirements } from "@buywise/contracts";
import { LLMProviderError } from "../errors";
import { buildRequirementPrompt } from "../requirementPrompt";
import type { LLMProvider } from "../types";

export interface GeminiTransport {
  generateContent(request: Record<string, unknown>): Promise<{ text?: string }>;
}
export type GeminiTransportFactory = (apiKey: string) => GeminiTransport;
const defaultFactory: GeminiTransportFactory = (apiKey) => new GoogleGenAI({ apiKey }).models as unknown as GeminiTransport;

const responseSchema = {
  type: "OBJECT", properties: {
    category: { type: "STRING", nullable: true },
    productTerms: { type: "ARRAY", items: { type: "STRING" } },
    budget: { type: "OBJECT", properties: { min: { type: "NUMBER", nullable: true }, max: { type: "NUMBER", nullable: true }, currency: { type: "STRING", enum: ["INR"] } }, required: ["min", "max", "currency"] },
    intendedUses: { type: "ARRAY", items: { type: "STRING" } }, priorities: { type: "ARRAY", items: { type: "STRING" } }, constraints: { type: "ARRAY", items: { type: "STRING" }
    }
  }, required: ["category", "productTerms", "budget", "intendedUses", "priorities", "constraints"]
};

export class GeminiLLMProvider implements LLMProvider {
  readonly name = "gemini" as const;
  private transport?: GeminiTransport;
  constructor(private readonly config: { apiKey?: string | undefined; model?: string | undefined; timeoutMs?: number | undefined } = {}, private readonly factory: GeminiTransportFactory = defaultFactory) {}

  private getTransport(): GeminiTransport {
    if (!this.config.apiKey?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", this.name, "Gemini API key is not configured.");
    if (!this.config.model?.trim()) throw new LLMProviderError("LLM_CONFIGURATION_ERROR", this.name, "Gemini model is not configured.");
    return this.transport ??= this.factory(this.config.apiKey);
  }
  async parseRequirements(query: string, options: { signal?: AbortSignal } = {}): Promise<ParsedRequirements> {
    const transport = this.getTransport();
    const timeout = this.config.timeoutMs ?? 15000;
    try {
      const request = { model: this.config.model, contents: buildRequirementPrompt(query), config: { responseMimeType: "application/json", responseSchema, temperature: 0.1, signal: options.signal } };
      const result = await Promise.race([
        transport.generateContent(request),
        new Promise<never>((_, reject) => setTimeout(() => reject(new LLMProviderError("LLM_TIMEOUT", this.name, "Gemini request timed out.")), timeout))
      ]);
      if (!result.text) throw new LLMProviderError("LLM_INVALID_RESPONSE", this.name, "Gemini returned no requirement data.");
      const validated = ParsedRequirementsSchema.safeParse(JSON.parse(result.text));
      if (!validated.success) throw new LLMProviderError("LLM_INVALID_RESPONSE", this.name, "Gemini returned invalid requirement data.", validated.error);
      return validated.data;
    } catch (error) {
      if (error instanceof LLMProviderError) throw error;
      if (error instanceof SyntaxError) throw new LLMProviderError("LLM_INVALID_RESPONSE", this.name, "Gemini returned malformed JSON.", error);
      throw new LLMProviderError("LLM_REQUEST_FAILED", this.name, "Gemini request failed.", error);
    }
  }
}
