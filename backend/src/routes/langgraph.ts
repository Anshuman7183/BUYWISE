import express,
{
  Request,
  Response
}
from "express";
import {
  formatProducts
}
from "../utils/responseFormatter";
import {
  app
}
from "../langgraph/graph";

import {
  saveMessage
}
from "../services/chatHistoryService";

const router =
  express.Router();

router.post(

  "/",

  async (

    req: Request,

    res: Response

  ) => {

    try {

      const {

        query,

        threadId = "default",

        userId

      } = req.body;


      /*
      Save user message
      */
      await saveMessage(

        threadId,

        "user",

        query

      );


      /*
      Execute LangGraph
      */
      const result =

        await app.invoke(

          {

            query,

            userId,

            amazonProducts: [],

            flipkartProducts: [],

            reviewedProducts: [],

            rankedProducts: [],

            finalProducts: [],

            messages: []

          },

          {

            configurable: {

              thread_id:

                threadId

            }

          }

        );


      /*
      Save assistant response
      */
      await saveMessage(

        threadId,

        "assistant",

        JSON.stringify(

          result.finalProducts

        )

      );


      const products=

formatProducts(
result.finalProducts
);

res.json({

success:true,

products

});

    }

    catch (error) {

      console.error(

        "LangGraph Error:",

        error

      );

      res.status(500).json({

        success: false,

        error:

          "LangGraph failed"

      });

    }

  }

);

export default router;