import type { RecommendationExplanationContext, RecommendationExplanationProvider } from "../types";
import type { RecommendationExplanation } from "../types";
import { validateGroundedExplanation } from "../schemas";

export class MockExplanationProvider implements RecommendationExplanationProvider {
  readonly name = "mock";
  async generateExplanation(context: RecommendationExplanationContext): Promise<RecommendationExplanation> {
    const products = context.products.map((product) => {
      const strengths = product.matchedSignals.slice(0, 3);
      const tradeoffs = [...product.missingSignals.slice(0, 3), ...(product.price === null ? ["Current price is unavailable"] : [])].filter((value, index, values) => values.indexOf(value) === index).slice(0, 3);
      return { productId: product.productId, summary: strengths.length ? `Ranked ${product.position} based on ${strengths.slice(0, 2).join(" and ")}.` : `Ranked ${product.position} using the available product facts.`, strengths, tradeoffs };
    });
    return validateGroundedExplanation({ overview: `These options are ordered against the requirements in your request using available factual signals.`, products }, context);
  }
}
