import express from "express";
import {
  getSearchHistory
} from "../services/historyService";

const router = express.Router();

router.get("/", async (_, res) => {

  try {

    const history =
      await getSearchHistory();

    res.json({
      success: true,
      history
    });

  } catch (error) {

    console.error(
      "History Route Error:",
      error
    );

    res.status(500).json({
      success: false,
      error: "Unable to fetch history"
    });

  }

});

export default router;