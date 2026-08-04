import express,
{
  Request,
  Response
}
from "express";
import { executeRecommendation } from "../services/recommendationService";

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

      // Temporary compatibility endpoint; use /api/recommendations for the canonical contract.
      const result = await executeRecommendation(query);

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
