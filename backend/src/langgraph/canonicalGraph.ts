import { END, START, StateGraph } from "@langchain/langgraph";
import { ProductState } from "./state";
import { createProductPipelineNode, type ProductPipelineExecutor } from "./nodes/productPipelineNode";
import { createRecommendationExplanationNode, type RecommendationExplanationExecutor } from "./nodes/recommendationExplanationNode";

export function createCanonicalGraph(pipeline?: ProductPipelineExecutor, explanationService?: RecommendationExplanationExecutor) {
  return new StateGraph(ProductState)
    .addNode("productPipeline", createProductPipelineNode(pipeline))
    .addNode("generateExplanation", createRecommendationExplanationNode(explanationService))
    .addEdge(START, "productPipeline")
    .addEdge("productPipeline", "generateExplanation")
    .addEdge("generateExplanation", END)
    .compile();
}

export const canonicalGraph = createCanonicalGraph();
