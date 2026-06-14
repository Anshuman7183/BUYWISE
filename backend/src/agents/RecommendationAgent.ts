import {
  askOllama
}
from "../services/ollama";
import {
  retrieveKnowledge
}
from "../rag/retriever";


import { Product }
from "../types/Product";

export class RecommendationAgent {

  async execute(
    query: string,
    products: Product[],
    preferences?: any,
    history?: any[]

  ) {

    if (
      products.length === 0
    ) {

      return [];

    }

    /*
    Top products only
    */
    const topProducts =
      products.slice(
        0,
        5
      );

    /*
    Query for RAG
    */
    const searchQuery =
      topProducts
        .map(
          p => p.name
        )
        .join(
          " "
        );

    const context =
  await retrieveKnowledge(query);

    const prompt = `

You are an expert AI shopping assistant.

Shopping knowledge:

${context}
User preferences:

Preferred brand:
${preferences?.preferred_brand}

Category:
${preferences?.category}

Budget:
${preferences?.budget}

Past searches:
${JSON.stringify(
preferences?.past_queries
)}

Conversation history:

${JSON.stringify(
history,
null,
2
)}

Products:

${JSON.stringify(
  topProducts,
  null,
  2
)}

Tasks:

1. Identify the best product.
2. Explain why it is the best.
3. Mention performance, value and features.
4. Keep the explanation under 3 lines.

`;

    const reasoning =
      await askOllama(
        prompt
      );

    return products.map(
      (
        product,
        index
      ) => ({

        ...product,

        aiRecommendation:
          reasoning,

        aiScore:
          Math.max(
            10 - index,
            1
          )

      })
    );

  }

}