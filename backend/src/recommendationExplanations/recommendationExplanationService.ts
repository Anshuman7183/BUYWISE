import { LLMProviderError } from "../llm/errors";
import { MockExplanationProvider } from "./providers/mockExplanationProvider";
import type { RecommendationExplanationContext, RecommendationExplanationProvider, RecommendationExplanationServiceResult } from "./types";

export class RecommendationExplanationService {
  constructor(private readonly primaryProvider: RecommendationExplanationProvider, private readonly fallbackProvider: RecommendationExplanationProvider = new MockExplanationProvider()) {}
  async generate(context: RecommendationExplanationContext, options: { signal?: AbortSignal } = {}): Promise<RecommendationExplanationServiceResult> {
    const started = Date.now();
    try { return { explanation: await this.primaryProvider.generateExplanation(context, options), provider: this.primaryProvider.name, fallbackUsed: false, warning: null, durationMs: Date.now() - started }; }
    catch (error) {
      if (options.signal?.aborted) throw error;
      try { return { explanation: await this.fallbackProvider.generateExplanation(context, options), provider: this.fallbackProvider.name, fallbackUsed: true, warning: "AI recommendation explanations were unavailable; a grounded local explanation was used.", durationMs: Date.now() - started }; }
      catch (fallbackError) { if (fallbackError instanceof LLMProviderError && fallbackError.code === "LLM_TIMEOUT") return { explanation: null, provider: this.fallbackProvider.name, fallbackUsed: true, warning: "Recommendation explanations are unavailable.", durationMs: Date.now() - started }; return { explanation: null, provider: this.fallbackProvider.name, fallbackUsed: true, warning: "Recommendation explanations are unavailable.", durationMs: Date.now() - started }; }
    }
  }
}
