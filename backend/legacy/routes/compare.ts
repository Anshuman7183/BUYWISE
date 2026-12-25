import express from "express";
import { ComparisonAgent } from "../agents/ComparisonAgent";

const router = express.Router();

router.post("/", async (req, res) => {

  try {

    const {
      productA,
      productB
    } = req.body;

    const agent =
      new ComparisonAgent();

    const result =
      await agent.execute(
        productA,
        productB
      );

    res.json({
      success: true,
      result
    });

  } catch (error) {

    console.error(
      "Comparison Route Error:",
      error
    );

    res.status(500).json({
      success: false,
      error: "Comparison failed"
    });

  }

});

export default router;