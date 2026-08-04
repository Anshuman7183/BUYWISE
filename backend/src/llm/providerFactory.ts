import { env, type ConfiguredLLMProvider } from "../config/env";
import { LLMProviderError } from "./errors";
import type { LLMProvider, LLMProviderName } from "./types";
import { GeminiLLMProvider, type GeminiTransportFactory } from "./providers/geminiProvider";
import { MockLLMProvider } from "./providers/mockProvider";
import { OllamaLLMProvider, type OllamaTransport } from "./providers/ollamaProvider";

export interface ProviderOverrides { geminiFactory?: GeminiTransportFactory; ollamaTransport?: OllamaTransport }
export function createLLMProvider(provider: LLMProviderName | ConfiguredLLMProvider = env.REQUIREMENT_LLM_PROVIDER, overrides: ProviderOverrides = {}): LLMProvider {
  if (provider === "mock") return new MockLLMProvider();
  if (provider === "gemini") return new GeminiLLMProvider({ apiKey: env.GEMINI_API_KEY, model: env.GEMINI_MODEL }, overrides.geminiFactory);
  if (provider === "ollama") return new OllamaLLMProvider({ baseUrl: env.OLLAMA_BASE_URL, model: env.OLLAMA_MODEL }, overrides.ollamaTransport);
  throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "mock", "Unsupported LLM provider.");
}
