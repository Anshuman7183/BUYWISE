import express, { type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import { ApiErrorSchema, ComparisonRequestSchema, ComparisonResponseSchema } from "@buywise/contracts";
import { compareProducts } from "../productComparison";
import type { ProductComparisonExecutor } from "../productComparison";

function sendError(res: Response, status: number, code: string, message: string, comparisonId: string) {
  res.status(status).json(ApiErrorSchema.parse({ error: { code, message, requestId: comparisonId, details: null } }));
}

export function createComparisonsRouter(executor: ProductComparisonExecutor = compareProducts) {
  const router = express.Router();
  router.post("/", (req: Request, res: Response) => {
    const comparisonId = randomUUID();
    const parsed = ComparisonRequestSchema.safeParse(req.body);
    if (!parsed.success) { console.error("[comparisons] invalid request", { comparisonId, code: "INVALID_COMPARISON_REQUEST" }); sendError(res, 400, "INVALID_COMPARISON_REQUEST", "The comparison request is invalid.", comparisonId); return; }
    try {
      const result = ComparisonResponseSchema.parse(executor(parsed.data.products, parsed.data.requirements, { query: parsed.data.query }));
      console.info("[comparisons] completed", { comparisonId: result.comparisonId, productCount: result.products.length, recommendedProductId: result.recommendation.productId, criterionCount: result.criteria.length, warningCount: result.warnings.length });
      res.json(result);
    } catch {
      console.error("[comparisons] comparison failure", { comparisonId, code: "COMPARISON_FAILED" });
      sendError(res, 500, "COMPARISON_FAILED", "Unable to compare the selected products.", comparisonId);
    }
  });
  return router;
}

export default createComparisonsRouter();
