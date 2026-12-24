import express, { type Express, type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import { randomUUID } from "node:crypto";
import { ApiErrorSchema } from "@buywise/contracts";
import recommendationsRoute from "./routes/recommendations";
import comparisonsRoute from "./routes/comparisons";
import advisorRoute from "./routes/advisor";
import type { RuntimeConfiguration } from "./config/runtime";
import { createRateLimit } from "./middlewares/rateLimit";
import { parseBoundedInteger } from "./config/env";

export type AppDependencies = { ready?: () => boolean };
function sendError(res: Response, status: number, code: string, message: string) { res.status(status).json(ApiErrorSchema.parse({ error: { code, message, requestId: randomUUID(), details: null } })); }

export function createApp(config: RuntimeConfiguration, dependencies: AppDependencies = {}): Express {
  const app = express();
  app.set("trust proxy", config.trustProxy);
  app.use(cors({ origin(origin, callback) { if (!origin || config.nodeEnv !== "production" || config.corsAllowedOrigins.includes(origin)) return callback(null, true); return callback(new Error("CORS_ORIGIN_DENIED")); } }));
  app.use(express.json({ limit: config.requestBodyLimit }));
  app.get("/", (_req, res) => res.json({ status: "Backend Running", service: "Product Recommendation Bot" }));
  app.get("/health", (_req, res) => res.json({ status: "ok", service: "buywise-backend" }));
  app.get("/version", (_req, res) => res.json({ version: config.releaseVersion, commit: config.commitSha, buildTime: config.buildTime }));
  app.get("/ready", (_req, res) => dependencies.ready?.() === false ? sendError(res, 503, "NOT_READY", "Service is not ready.") : res.json({ status: "ready" }));
  // Searches and advisor replies cost quota; one limiter covers both.
  const limit = createRateLimit({ perMinute: parseBoundedInteger(process.env.RATE_LIMIT_PER_MINUTE, 10, 1, 1000), perDay: parseBoundedInteger(process.env.RATE_LIMIT_PER_DAY, 500, 1, 100000) });
  app.use(["/api/recommendations", "/api/advisor", "/advisor"], limit);
  app.use("/api/recommendations", recommendationsRoute);
  app.use("/api/comparisons", comparisonsRoute);
  app.use("/api/advisor", advisorRoute);
  app.use("/advisor", advisorRoute);
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (typeof error === "object" && error !== null && "type" in error && (error as { type?: unknown }).type === "entity.too.large") { sendError(res, 413, "REQUEST_TOO_LARGE", "Request body is too large."); return; }
    if (error instanceof Error && error.message === "CORS_ORIGIN_DENIED") { sendError(res, 403, "CORS_ORIGIN_DENIED", "Origin is not allowed."); return; }
    sendError(res, 500, "INTERNAL_ERROR", "An unexpected error occurred.");
  });
  return app;
}
