import {
  searchAmazon,
} from "../services/amazonAPI";

export class AmazonAgent {

  async execute(
    query: string
  ) {

    console.log(
      "Amazon Agent Running..."
    );

    return await searchAmazon(
      query
    );
  }
}