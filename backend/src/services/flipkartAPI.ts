import "dotenv/config";
import axios from "axios";

export async function searchFlipkart(
  query: string
) {

  try {

    const response = await axios.get(
      "https://serpapi.com/search.json",
      {
        params: {
          engine: "google",
          q: `${query} Flipkart`,
          api_key: process.env.SERP_API_KEY,
        },
      }
    );

    const products =
      response.data.organic_results || [];

    return products.map(
      (
        item: any,
        index: number
      ) => ({
        id: index + 100,

        name:
          item.title || "",

        price: 0,

        rating: 0,

        reviewCount: 0,

        image: "",

        buyUrl:
          item.link || "",

        source:
          "Flipkart",
      })
    );

  } catch (error) {

    console.error(
      "Flipkart API Error:",
      error
    );

    return [];
  }
}