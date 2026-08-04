import type {
  ProductStateType
}
from "../types/ProductState";
import { ComparisonAgent }
from "../agents/ComparisonAgent";

import { ProductAdvisorAgent }
from "../agents/ProductAdvisorAgent";

import { askOllama }
from "../services/ollama";

const comparisonAgent =
  new ComparisonAgent();

const advisorAgent =
  new ProductAdvisorAgent();


export async function compareNode(
  state: ProductStateType
) {

  console.log(
    "Compare Node Running..."
  );

  const result =

    await comparisonAgent.execute(
      state.query,
      state.finalProducts || []
    );

  return {

    comparisonResult:
      result

  };

}



export async function adviceNode(
  state: ProductStateType
) {

  console.log(
    "Advice Node Running..."
  );

  const result =

    await advisorAgent.execute(
      state.query,
      state.finalProducts || []
    );

  return {

    adviceResult:
      result

  };

}



export async function explainNode(
  state: ProductStateType
) {

  console.log(
    "Explain Node Running..."
  );

  const explanation =

    await askOllama(

      `
Explain this query briefly:

${state.query}

Keep answer under 3 lines.
`

    );

  return {

    explanation

  };

}