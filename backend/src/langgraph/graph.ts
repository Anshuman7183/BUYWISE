import {
  StateGraph,
  START,
  END
}
from "@langchain/langgraph";

import {
  ProductState
}
from "./state";

import {
  amazonNode,
  flipkartNode,
  reviewNode,
  rankingNode,
  recommendationNode
}
from "./nodes";

import {
  supervisorNode
}
from "./supervisorNode";

import {
  compareNode,
  adviceNode,
  explainNode
}
from "./specialNodes";

import {
  memory
}
from "./memory";

const workflow =
  new StateGraph(
    ProductState
  )

    .addNode(
      "supervisor",
      supervisorNode
    )

    .addNode(
      "amazon",
      amazonNode
    )

    .addNode(
      "flipkart",
      flipkartNode
    )

    .addNode(
      "review",
      reviewNode
    )

    .addNode(
      "ranking",
      rankingNode
    )

    .addNode(
      "recommendation",
      recommendationNode
    )

    .addNode(
      "compare",
      compareNode
    )

    .addNode(
      "advice",
      adviceNode
    )

    .addNode(
      "explain",
      explainNode
    );


/*
START
↓
Supervisor
*/
workflow.addEdge(
  START,
  "supervisor"
);


/*
Conditional routing
*/
workflow.addConditionalEdges(

  "supervisor",

  (state) => {

    return state.route || "recommend";

  },

  {

    recommend:
      "amazon",

    compare:
      "compare",

    advice:
      "advice",

    explain:
      "explain"

  }

);


/*
Recommendation pipeline
*/
workflow.addEdge(
  "amazon",
  "flipkart"
);

workflow.addEdge(
  "flipkart",
  "review"
);

workflow.addEdge(
  "review",
  "ranking"
);

workflow.addEdge(
  "ranking",
  "recommendation"
);

workflow.addEdge(
  "recommendation",
  END
);


/*
Special routes
*/
workflow.addEdge(
  "compare",
  END
);

workflow.addEdge(
  "advice",
  END
);

workflow.addEdge(
  "explain",
  END
);


export const app =
  workflow.compile();