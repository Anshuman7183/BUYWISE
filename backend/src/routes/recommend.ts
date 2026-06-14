import express,
{
  Request,
  Response
}
from "express";

import {
  app
}
from "../langgraph/graph";

const router =
  express.Router();

router.post(
  "/",
  async (
    req: Request,
    res: Response
  ) => {

    try {

      const { query } =
        req.body;

      const result =
        await app.invoke({

          query,

          amazonProducts: [],

          flipkartProducts: [],

          reviewedProducts: [],

          rankedProducts: [],

          finalProducts: [],

          messages: []

        });

      res.json({

        success: true,

        products:
          result.finalProducts

      });

    }

    catch (error) {

      console.error(error);

      res.status(500).json({

        success: false,

        error:
          "Recommendation failed"

      });

    }

  }
);

export default router;