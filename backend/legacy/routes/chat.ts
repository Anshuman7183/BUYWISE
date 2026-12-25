import express from "express";
import { askOllama } from "../services/ollama";

const router = express.Router();

router.post("/", async (req, res) => {

  try {

    const { message } = req.body;

    if (!message) {

      return res.status(400).json({
        success: false,
        error: "Message required"
      });

    }

    const prompt = `
You are an AI Shopping Assistant.

Your tasks:
- Recommend products.
- Compare products.
- Explain pros and cons.
- Give concise answers.
- Focus on electronics.

User:
${message}
`;

    const reply =
      await askOllama(prompt);

    res.json({
      success: true,
      reply
    });

  } catch (error) {

    console.error(
      "Chat Route Error:",
      error
    );

    res.status(500).json({
      success: false,
      error: "Failed to generate response"
    });

  }

});

export default router;