import { Annotation }
from "@langchain/langgraph";
import type { ParsedRequirements, Product, RecommendationSource } from "@buywise/contracts";
import type { RankedProductRecord } from "../productRanking";
import type { RecommendationExplanation } from "../recommendationExplanations";

export const ProductState =

  Annotation.Root({

    query:

      Annotation<string>(),

    requirements:

      Annotation<ParsedRequirements | undefined>(),

    rankedProductRecords:

      Annotation<RankedProductRecord[] | undefined>(),

    slightlyOverBudget:

      Annotation<Product[] | undefined>(),

    closeMatches:
      Annotation<Product[] | undefined>(),

    products:

      Annotation<Product[] | undefined>(),

    sources:

      Annotation<RecommendationSource[] | undefined>(),

    warnings:

      Annotation<string[] | undefined>(),

    productPipelineStatus:

      Annotation<"success" | "partial" | "failed" | undefined>(),

    recommendationExplanation:

      Annotation<RecommendationExplanation | null | undefined>(),

    explanationProvider:

      Annotation<string | undefined>(),

    explanationFallbackUsed:

      Annotation<boolean | undefined>(),

    explanationDurationMs:

      Annotation<number | undefined>(),

    userId:

      Annotation<string | undefined>(),

    route:

      Annotation<string | undefined>(),

    messages:

      Annotation<any[]>(),

    amazonProducts:

      Annotation<any[]>(),

    flipkartProducts:

      Annotation<any[]>(),

    reviewedProducts:

      Annotation<any[]>(),

    rankedProducts:

      Annotation<any[]>(),

    finalProducts:

      Annotation<any[]>(),

    comparisonResult:

      Annotation<string | undefined>(),

    adviceResult:

      Annotation<string | undefined>(),

    explanation:

      Annotation<any>()

  });

export type State =
  typeof ProductState.State;
