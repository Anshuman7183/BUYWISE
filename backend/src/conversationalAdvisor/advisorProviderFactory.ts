import { env, type ConfiguredLLMProvider } from "../config/env";
import { LLMProviderError } from "../llm/errors";
import { GeminiAdvisorProvider, type GeminiAdvisorFactory } from "./providers/geminiAdvisorProvider";
import { MockAdvisorProvider } from "./providers/mockAdvisorProvider";
import { OllamaAdvisorProvider, type OllamaAdvisorTransport } from "./providers/ollamaAdvisorProvider";
import type { ConversationalAdvisorProvider } from "./types";

export type AdvisorProviderOverrides = { geminiFactory?: GeminiAdvisorFactory; ollamaTransport?: OllamaAdvisorTransport };
export function createAdvisorProvider(provider: ConfiguredLLMProvider = env.ADVISOR_LLM_PROVIDER, overrides: AdvisorProviderOverrides = {}): ConversationalAdvisorProvider {
  if (provider === "mock") return new MockAdvisorProvider();
  if (provider === "gemini") return new GeminiAdvisorProvider({ ...(env.GEMINI_API_KEY ? { apiKey: env.GEMINI_API_KEY } : {}), ...(env.GEMINI_MODEL ? { model: env.GEMINI_MODEL } : {}) }, overrides.geminiFactory);
  if (provider === "ollama") return new OllamaAdvisorProvider({ baseUrl: env.OLLAMA_BASE_URL, ...(env.OLLAMA_MODEL ? { model: env.OLLAMA_MODEL } : {}) }, overrides.ollamaTransport);
  throw new LLMProviderError("LLM_CONFIGURATION_ERROR", "mock", "Unsupported advisor provider.");
}
