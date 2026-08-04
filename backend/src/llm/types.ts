import type { ParsedRequirements } from "@buywise/contracts";

export type LLMProviderName = "gemini" | "ollama" | "mock";

export interface LLMProvider {
  readonly name: LLMProviderName;
  parseRequirements(query: string, options?: { signal?: AbortSignal }): Promise<ParsedRequirements>;
}
