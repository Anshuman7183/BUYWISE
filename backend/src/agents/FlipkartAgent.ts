import {
  searchFlipkart
} from "../services/flipkartAPI";

export class FlipkartAgent {

  async execute(query: string) {

    console.log(
      "Flipkart Agent Running..."
    );

    return await searchFlipkart(query);

  }
}