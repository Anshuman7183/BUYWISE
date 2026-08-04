import type { ConversationalAdvisorContext, ConversationalAdvisorProvider, ConversationalAdvisorReply } from "../types";
import { validateGroundedAdvisorReply } from "../schemas";

export class MockAdvisorProvider implements ConversationalAdvisorProvider {
  readonly name = "mock";
  async generateReply(context: ConversationalAdvisorContext, userMessage: string): Promise<ConversationalAdvisorReply> {
    const message = userMessage.trim(); const lower = message.toLowerCase();
    const mentioned = context.products.find((product) => product.productId === message || product.title.toLowerCase() === lower);
    const refs = (terms: string[]) => (context.knowledgeEvidence ?? []).filter((item) => terms.some((term) => `${item.title} ${item.heading} ${item.content} ${item.category}`.toLowerCase().includes(term))).map((item) => item.citationId).slice(0, 4);
    const budget = message.match(/(?:under|below)\s*₹?\s*([\d,]+)/i)?.[1]?.replace(/,/g, "");
    let reply: ConversationalAdvisorReply;
    if (budget) reply = { answer: `I can search again for options under ₹${Number(budget).toLocaleString("en-IN")} using the stated requirements.`, referencedProductIds: [], referencedKnowledgeIds: [], nextAction: "new_search", suggestedQuery: message };
    else if (/compare|selected/i.test(lower)) reply = { answer: context.selectedProductIds.length >= 2 ? "I can compare the selected products using their supplied factual criteria." : "Select at least two products before comparing them.", referencedProductIds: context.selectedProductIds, referencedKnowledgeIds: [], nextAction: context.selectedProductIds.length >= 2 ? "compare_selected" : "none", suggestedQuery: null };
    else if (/cheaper|cheapest|price/i.test(lower)) {
      const priced = context.products.filter((product) => product.price !== null).sort((a, b) => (a.price ?? 0) - (b.price ?? 0)); const cheapest = priced[0];
      reply = cheapest ? { answer: `${cheapest.title} has the lowest supplied current price at ₹${(cheapest.price ?? 0).toLocaleString("en-IN")}.`, referencedProductIds: [cheapest.productId], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null } : { answer: "Current prices are unavailable for the available products, so I cannot determine which is cheaper.", referencedProductIds: [], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null };
    } else if (/rating|rated/i.test(lower)) {
      const rated = context.products.filter((product) => product.rating !== null).sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0)); const highestRated = rated[0];
      reply = highestRated ? { answer: `${highestRated.title} has the highest supplied rating at ${(highestRated.rating ?? 0).toFixed(1)} out of 5.`, referencedProductIds: [highestRated.productId], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null } : { answer: "Ratings are unavailable for the available products.", referencedProductIds: [], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null };
    } else if (/missing|information/i.test(lower)) {
      const missing = context.products[0]?.missingSignals.slice(0, 3) ?? []; reply = { answer: missing.length ? `Some information is unavailable, including ${missing.join(", ")}.` : "No specific missing information was recorded for the available products.", referencedProductIds: mentioned ? [mentioned.productId] : [], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null };
    } else if (/why|recommend/i.test(lower) && context.recommendationExplanation) {
      reply = { answer: context.recommendationExplanation.overview, referencedProductIds: context.recommendationExplanation.products.map((product) => product.productId).slice(0, 4), referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null };
    } else if (/16\s*gb|memory|ram|upgradeab/i.test(lower)) {
      const knowledge = refs(["memory", "ram", "coding"]); reply = { answer: knowledge.length ? "The supplied buying guidance says memory capacity should be considered alongside workload and upgradeability; it does not make a product-specific claim." : "The available buying guidance does not contain enough information to answer this generally.", referencedProductIds: [], referencedKnowledgeIds: knowledge, nextAction: "none", suggestedQuery: null };
    } else if (/battery|portable|portability|charger|carry/i.test(lower)) {
      const knowledge = refs(["battery", "portability", "portable"]); reply = { answer: knowledge.length ? "The supplied buying guidance recommends checking battery capacity alongside observed runtime, charger weight, total carrying weight, thermals and ports; unspecified measurements remain unknown." : "The available buying guidance does not contain enough information to answer this generally.", referencedProductIds: [], referencedKnowledgeIds: knowledge, nextAction: "none", suggestedQuery: null };
    } else if (/core count|cores|faster laptop/i.test(lower)) {
      const knowledge = refs(["cpu", "core", "performance"]); reply = { answer: knowledge.length ? "The supplied buying guidance treats core and thread counts as incomplete indicators; sustained workload fit and cooling also matter." : "The available buying guidance does not contain enough information to answer this generally.", referencedProductIds: [], referencedKnowledgeIds: knowledge, nextAction: "none", suggestedQuery: null };
    } else reply = { answer: "I can answer questions about the supplied prices, ratings, missing information, selected products, or a new search.", referencedProductIds: mentioned ? [mentioned.productId] : [], referencedKnowledgeIds: [], nextAction: "none", suggestedQuery: null };
    return validateGroundedAdvisorReply(reply, context);
  }
}
