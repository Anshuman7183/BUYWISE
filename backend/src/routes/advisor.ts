import express from "express";
import { ProductAdvisorAgent } from "../agents/ProductAdvisorAgent";

const router = express.Router();

router.post("/", async (req, res) => {

  try {

    const {
      query,
      products
    } = req.body;

    const agent =
      new ProductAdvisorAgent();

    const response =
      await agent.execute(
        query,
        products
      );

    res.json({
      success: true,
      advisorResponse: response
    });

  } catch (error) {

    console.error(
      "Advisor Route Error:",
      error
    );

    res.status(500).json({
      success: false,
      error: "Failed to generate advice"
    });

  }

});

export default router;