import dotenv from "dotenv";

dotenv.config();
import express from "express";
import cors from "cors";
import historyRoute from "./routes/history";
import compareRoute from "./routes/compare";
import advisorRoute from "./routes/advisor";
import chatRoute from "./routes/chat";
import langgraphRoutes from "./routes/langgraph";
import recommendRoute
from "./routes/recommend";


const app = express();

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    status: "Backend Running",
    service: "Product Recommendation Bot"
  });
});

app.use("/recommend", recommendRoute);
app.use(
  "/api/langgraph",
  langgraphRoutes
);
app.use("/chat", chatRoute);
app.use(
 "/history",
 historyRoute
);
app.use(
 "/compare",
 compareRoute
);
app.use(
 "/advisor",
 advisorRoute
);


app.listen(5000, () => {
  console.log(
    "Server running on port 5000"
  );
});