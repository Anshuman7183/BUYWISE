import "dotenv/config";

import {
  app
}
from "./src/langgraph/graph";

async function main() {

  const result =
    await app.invoke({

      query:
        "wireless headphones",

      amazonProducts: [],

      flipkartProducts: [],

      reviewedProducts: [],

      rankedProducts: [],

      finalProducts: []

    });

  console.log(

    result.finalProducts

  );

}

main();