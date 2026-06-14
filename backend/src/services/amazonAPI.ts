import "dotenv/config";
import axios from "axios";

export async function searchAmazon(
  query: string
) {
  try {

    const response = await axios.get(
      "https://serpapi.com/search.json",
      {
        params: {
          engine: "amazon",
          amazon_domain: "amazon.in",
          k: query,
          api_key: process.env.SERP_API_KEY,
        },
      }
    );

    const products =
      response.data.organic_results || [];

    return products.map(
      (item: any, index: number) => ({
        id: index + 1,

        name:
          item.title || "",

        price:
          item.price?.value || 0,

        rating:
          item.rating || 0,

        reviewCount:
          item.reviews || 0,

        image:
          item.thumbnail || "",

        buyUrl:
          item.link || "",

        source:
          "Amazon",
      })
    );

  } catch (error) {

    console.error(
      "Amazon API Error:",
      error
    );

    return [];
  }
}