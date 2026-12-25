import type { ParsedRequirements } from "@buywise/contracts";
import type { RunnableConfig } from "@langchain/core/runnables";
import { productPipelineService, type ProductPipelineResult, type ProductPipelineService } from "../../productPipeline";
import type { State } from "../state";

export type ProductPipelineExecutor = Pick<ProductPipelineService, "process">;

export function createProductPipelineNode(pipeline: ProductPipelineExecutor = productPipelineService) {
  return async (state: State, config?: RunnableConfig) => {
    const requirements = state.requirements as ParsedRequirements | undefined;
    if (!requirements) throw new Error("Validated requirements are required for the canonical product pipeline.");
    const options = config?.signal ? { signal: config.signal } : {};
    const result: ProductPipelineResult = await pipeline.process({ query: state.query, requirements }, options);
    return {
      rankedProductRecords: result.records,
      products: result.records.map((record) => record.product),
      slightlyOverBudget: (result.slightlyOverRecords ?? []).map((record) => record.product),
      closeMatches: (result.closeRecords ?? []).map((record) => record.product),
      sources: result.sources,
      warnings: result.warnings,
      productPipelineStatus: result.status
    };
  };
}

export const productPipelineNode = createProductPipelineNode();
