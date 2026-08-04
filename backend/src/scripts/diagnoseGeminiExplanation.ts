import { env } from "../config/env";
import { classifyGeminiDiagnosticFailure, type GeminiDiagnosticFailureCode } from "../llm/geminiDiagnosticClassifier";
import { GeminiExplanationProvider } from "../recommendationExplanations/providers/geminiExplanationProvider";
import type { RecommendationExplanationProvider, RecommendationExplanationContext } from "../recommendationExplanations";

export type GeminiDiagnosticResult = {
  keyConfigured: boolean;
  modelConfigured: boolean;
  model: string | null;
  status: "success" | "failed";
  structuredOutputValid: boolean;
  groundingValidationPassed: boolean;
  explainedProductCount: number;
  durationMs: number;
  failureCode: GeminiDiagnosticFailureCode | null;
  generationRequestCount: number;
};

export const diagnosticContext: RecommendationExplanationContext = {
  query: "Fictional laptop comparison for coding and college",
  requirements: { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: ["coding", "college"], priorities: ["performance", "portability"], constraints: [] },
  products: [
    { productId: "fictional-laptop-alpha", title: "Fictional Alpha 14", merchant: "Sample Merchant", price: 64990, originalPrice: 69990, rating: 4.4, reviewCount: 210, category: "laptop", availability: "In stock", specifications: { processor: "Sample Core i7", memory: "16 GB", storage: "512 GB SSD", weight: "1.5 kg" }, position: 1, matchedSignals: ["Within budget", "16 GB RAM", "Portable weight"], missingSignals: ["Battery information unavailable"] },
    { productId: "fictional-laptop-beta", title: "Fictional Beta 15", merchant: "Demo Merchant", price: 58990, originalPrice: null, rating: 4.1, reviewCount: 120, category: "laptop", availability: null, specifications: { processor: "Sample Core i5", memory: "16 GB", storage: "512 GB SSD" }, position: 2, matchedSignals: ["Within budget", "16 GB RAM"], missingSignals: ["Weight information unavailable", "Availability information unavailable"] }
  ]
};

export async function runGeminiExplanationDiagnostic(options: { provider?: RecommendationExplanationProvider; keyConfigured?: boolean; model?: string | null } = {}): Promise<GeminiDiagnosticResult> {
  const keyConfigured = options.keyConfigured ?? Boolean(env.GEMINI_API_KEY?.trim());
  const model = options.model === undefined ? (env.GEMINI_MODEL?.trim() || null) : options.model;
  const modelConfigured = Boolean(model);
  const started = Date.now();
  if (!keyConfigured) return { keyConfigured, modelConfigured, model, status: "failed", structuredOutputValid: false, groundingValidationPassed: false, explainedProductCount: 0, durationMs: Date.now() - started, failureCode: "GEMINI_KEY_NOT_CONFIGURED", generationRequestCount: 0 };
  if (!modelConfigured) return { keyConfigured, modelConfigured, model, status: "failed", structuredOutputValid: false, groundingValidationPassed: false, explainedProductCount: 0, durationMs: Date.now() - started, failureCode: "GEMINI_MODEL_NOT_CONFIGURED", generationRequestCount: 0 };
  const provider = options.provider ?? new GeminiExplanationProvider({ ...(env.GEMINI_API_KEY ? { apiKey: env.GEMINI_API_KEY } : {}), model: model as string });
  try {
    const explanation = await provider.generateExplanation(diagnosticContext);
    return { keyConfigured, modelConfigured, model, status: "success", structuredOutputValid: true, groundingValidationPassed: true, explainedProductCount: explanation.products.length, durationMs: Date.now() - started, failureCode: null, generationRequestCount: 1 };
  } catch (error) {
    return { keyConfigured, modelConfigured, model, status: "failed", structuredOutputValid: false, groundingValidationPassed: false, explainedProductCount: 0, durationMs: Date.now() - started, failureCode: classifyGeminiDiagnosticFailure(error), generationRequestCount: 1 };
  }
}

function printResult(result: GeminiDiagnosticResult): void {
  console.log(`Gemini key configured: ${result.keyConfigured ? "yes" : "no"}`);
  console.log(`Gemini model configured: ${result.modelConfigured ? "yes" : "no"}`);
  console.log(`Configured model: ${result.model ?? "unknown"}`);
  console.log(`Diagnostic status: ${result.status}`);
  console.log(`Structured output valid: ${result.structuredOutputValid ? "yes" : "no"}`);
  console.log(`Grounding validation passed: ${result.groundingValidationPassed ? "yes" : "no"}`);
  console.log(`Explained product count: ${result.explainedProductCount}`);
  console.log(`Duration: ${result.durationMs}ms`);
  console.log(`Failure classification: ${result.failureCode ?? "none"}`);
  console.log(`Generation request count: ${result.generationRequestCount}`);
}

if (require.main === module) {
  runGeminiExplanationDiagnostic().then(printResult).catch(() => printResult({ keyConfigured: false, modelConfigured: false, model: null, status: "failed", structuredOutputValid: false, groundingValidationPassed: false, explainedProductCount: 0, durationMs: 0, failureCode: "GEMINI_UNKNOWN_ERROR", generationRequestCount: 0 }));
}
