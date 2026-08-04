import { ParsedRequirementsSchema, type ParsedRequirements } from "@buywise/contracts";
import { createLLMProvider } from "../llm";
import { LLMProviderError, type LLMErrorCode } from "../llm/errors";
import type { LLMProvider, LLMProviderName } from "../llm/types";
import { MockLLMProvider } from "../llm/providers/mockProvider";

export interface RequirementParsingResult {
  requirements: ParsedRequirements;
  provider: LLMProviderName;
  usedFallback: boolean;
  errorCode?: LLMErrorCode;
  durationMs: number;
}

const conservativeRequirements = (): ParsedRequirements => ParsedRequirementsSchema.parse({
  category: null,
  budget: { min: null, max: null, currency: "INR" },
  intendedUses: [],
  priorities: [],
  constraints: []
});

export class RequirementParsingService {
  constructor(
    private readonly primaryProvider: LLMProvider = createLLMProvider(),
    private readonly fallbackProvider: LLMProvider = new MockLLMProvider()
  ) {}

  async parse(query: string): Promise<RequirementParsingResult> {
    const startedAt = Date.now();
    try {
      const requirements = ParsedRequirementsSchema.parse(await this.primaryProvider.parseRequirements(query));
      return { requirements, provider: this.primaryProvider.name, usedFallback: false, durationMs: Date.now() - startedAt };
    } catch (error) {
      const errorCode = error instanceof LLMProviderError ? error.code : "LLM_INVALID_RESPONSE";
      try {
        const requirements = ParsedRequirementsSchema.parse(await this.fallbackProvider.parseRequirements(query));
        return { requirements, provider: this.fallbackProvider.name, usedFallback: true, errorCode, durationMs: Date.now() - startedAt };
      } catch {
        return { requirements: conservativeRequirements(), provider: this.fallbackProvider.name, usedFallback: true, errorCode, durationMs: Date.now() - startedAt };
      }
    }
  }
}

export const requirementParsingService = new RequirementParsingService();
