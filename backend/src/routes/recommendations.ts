import { demoExamples, findSamples } from "../demo/sampleCatalogue";
import express, { type Request, type Response } from "express";
import { randomUUID } from "node:crypto";
import {
  ApiErrorSchema,
  RecommendationRequestSchema,
  RecommendationResponseSchema
} from "@buywise/contracts";
import { executeCanonicalRecommendation, type CanonicalGraphExecutor } from "../services/recommendationService";
import { canonicalGraph } from "../langgraph/canonicalGraph";
import { requirementParsingService, type RequirementParsingService } from "../services/requirementParsingService";

function sendApiError(
  res: Response,
  status: number,
  code: string,
  message: string,
  requestId: string
) {
  const error = ApiErrorSchema.parse({
    error: { code, message, requestId, details: null }
  });
  res.status(status).json(error);
}

export function createRecommendationsRouter(parser: RequirementParsingService = requirementParsingService, graph: CanonicalGraphExecutor = canonicalGraph) {
  const router = express.Router();
  router.post("/", async (req: Request, res: Response) => {
  const requestId = randomUUID();
  const abortController = new AbortController();
  const onAborted = () => abortController.abort();
  req.once("aborted", onAborted);
  const parsedRequest = RecommendationRequestSchema.safeParse(req.body);

  if (!parsedRequest.success) {
    console.error("[recommendations] invalid request", {
      requestId,
      code: "INVALID_REQUEST"
    });
    sendApiError(
      res,
      400,
      "INVALID_REQUEST",
      "The recommendation query is invalid.",
      requestId
    );
    return;
  }

  try {
    const query = parsedRequest.data.query;
    const parsedRequirements = await parser.parse(query);
    console.info("[recommendations] requirement parsing", {
      requestId,
      provider: parsedRequirements.provider,
      fallback: parsedRequirements.usedFallback,
      ...(parsedRequirements.errorCode ? { errorCode: parsedRequirements.errorCode } : {}),
      durationMs: parsedRequirements.durationMs
    });
    const result = await executeCanonicalRecommendation(query, parsedRequirements.requirements, graph, { signal: abortController.signal });
    console.info("[recommendations] product pipeline", {
      requestId,
      status: result.status,
      finalCount: result.products.length,
      sources: result.sources.map((source) => ({ name: source.name, status: source.status, productCount: source.productCount }))
    });
    console.info("[recommendations] explanation", {
      requestId,
      provider: result.explanationProvider ?? "none",
      fallback: result.explanationFallbackUsed ?? false,
      generated: result.explanation !== null,
      explainedProductCount: result.explanation?.products.length ?? 0,
      durationMs: result.explanationDurationMs ?? 0
    });
    const warnings = [...result.warnings];
    if (parsedRequirements.usedFallback) warnings.unshift("Understanding is limited right now: simple rules are reading your request, so it may miss part of what you asked.");

    const notCovered = result.sources.some((source) => source.name === "mock") && Boolean(parsedRequirements.requirements.productTerms?.length)
      && findSamples(parsedRequirements.requirements.productTerms, parsedRequirements.requirements.category).length === 0;

    const response = RecommendationResponseSchema.safeParse({
      requestId,
      query,
      requirements: parsedRequirements.requirements,
      products: result.products,
      slightlyOverBudget: result.slightlyOverBudget,
      closeMatches: result.closeMatches,
      summary: null,
      reader: parsedRequirements.provider === "gemini" ? "gemini" : "rules",
      ...(notCovered ? { demoExamples } : {}),
      explanation: result.explanation,
      warnings: [...new Set(warnings)],
      sources: result.sources,
      generatedAt: new Date().toISOString()
    });

    if (!response.success) {
      console.error("[recommendations] response validation failed", {
        requestId,
        code: "RESPONSE_VALIDATION_FAILED"
      });
      sendApiError(
        res,
        500,
        "RESPONSE_VALIDATION_FAILED",
        "The recommendation response could not be validated.",
        requestId
      );
      return;
    }

    res.json(response.data);
  } catch {
    console.error("[recommendations] pipeline failure", {
      requestId,
      code: "RECOMMENDATION_FAILED"
    });
    sendApiError(
      res,
      500,
      "RECOMMENDATION_FAILED",
      "Unable to generate recommendations.",
      requestId
    );
  } finally {
    req.off("aborted", onAborted);
  }
  });
  return router;
}

const router = createRecommendationsRouter();
export default router;
