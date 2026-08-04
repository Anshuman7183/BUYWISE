import { askOllama } from "../services/ollama";

export class ReviewAgent {

  async execute(products: any[]) {

    console.log("Review Agent Running...");

    const updatedProducts = [];

    for (const product of products) {

      const prompt = `
Product Name:
${product.name}

Rating:
${product.rating}

Write:

1. A short review summary (1 sentence).
2. A sentiment score out of 100.

Return ONLY in this format:

Summary: ...
Score: ...
`;

      try {

        const response = await askOllama(prompt);

        const summaryMatch =
          response.match(/Summary:\s*(.*)/i);

        const scoreMatch =
          response.match(/Score:\s*(\d+)/i);

        updatedProducts.push({
          ...product,

          reviewSummary:
            summaryMatch?.[1] ||
            "Good overall performance.",

          sentimentScore:
            Number(scoreMatch?.[1]) || 85,
        });

      } catch (error) {

        updatedProducts.push({
          ...product,

          reviewSummary:
            "Good overall performance.",

          sentimentScore: 85,
        });

      }
    }

    return updatedProducts;
  }
}