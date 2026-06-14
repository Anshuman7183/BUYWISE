import { tool } from "@langchain/core/tools";
import { AmazonAgent } from "../agents/AmazonAgent";
import { FlipkartAgent } from "../agents/FlipkartAgent";

const amazonAgent = new AmazonAgent();
const flipkartAgent = new FlipkartAgent();

export const amazonTool = tool(
  async (query: string) => {
    return await amazonAgent.execute(query);
  },
  {
    name: "amazon_search",
    description: "Search Amazon products"
  }
);

export const flipkartTool = tool(
  async (query: string) => {
    return await flipkartAgent.execute(query);
  },
  {
    name: "flipkart_search",
    description: "Search Flipkart products"
  }
);