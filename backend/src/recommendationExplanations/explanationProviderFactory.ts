import { env } from "../config/env";
import type { RecommendationExplanationProvider } from "./types";
import { MockExplanationProvider } from "./providers/mockExplanationProvider";
import { GeminiExplanationProvider, type GeminiExplanationFactory } from "./providers/geminiExplanationProvider";
import { OllamaExplanationProvider, type OllamaExplanationTransport } from "./providers/ollamaExplanationProvider";
export function createExplanationProvider(provider = env.EXPLANATION_LLM_PROVIDER, overrides: { geminiFactory?: GeminiExplanationFactory; ollamaTransport?: OllamaExplanationTransport } = {}): RecommendationExplanationProvider {
  if (provider === "gemini") return new GeminiExplanationProvider({ ...(env.GEMINI_API_KEY ? { apiKey: env.GEMINI_API_KEY } : {}), ...(env.GEMINI_MODEL ? { model: env.GEMINI_MODEL } : {}) }, overrides.geminiFactory);
  if (provider === "ollama") return new OllamaExplanationProvider({ baseUrl: env.OLLAMA_BASE_URL, ...(env.OLLAMA_MODEL ? { model: env.OLLAMA_MODEL } : {}) }, overrides.ollamaTransport);
  return new MockExplanationProvider();
}
