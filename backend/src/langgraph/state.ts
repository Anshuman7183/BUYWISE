import { Annotation }
from "@langchain/langgraph";

export const ProductState =

  Annotation.Root({

    query:

      Annotation<string>(),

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