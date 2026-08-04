export class RankingAgent {

  async execute(products: any[]) {

    const scoredProducts = products.map((product) => {

      const rating =
        Number(product.rating) || 4;

      const sentiment =
        Number(product.sentimentScore) || 80;

      const reviewCount =
        Number(product.reviewCount) || 0;

      const price =
        Number(
          String(product.price || "0")
            .replace(/[₹,]/g, "")
        ) || 50000;

      /*
      Source bonus
      */
      let sourceBonus = 0;

      if (product.source === "Amazon") {
        sourceBonus = 5;
      }
      else if (product.source === "Flipkart") {
        sourceBonus = 3;
      }

      /*
      AI recommendation score
      */
      const aiScore =
        Number(product.aiScore) || 0;

      /*
      Final Score Formula
      */
      const score =

        rating * 20 +

        sentiment +

        reviewCount / 100 +

        sourceBonus +

        aiScore -

        price / 20000;

      return {

        ...product,

        finalScore:
          Number(score.toFixed(2))

      };

    });

    return scoredProducts.sort(
      (a, b) =>
        b.finalScore - a.finalScore
    );

  }

}