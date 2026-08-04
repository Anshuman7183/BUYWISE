import { RecommendationResponseSchema, ComparisonResponseSchema, AdvisorResponseSchema } from "../shared/dist/index.js";

const base = normalizeUrl(process.env.BUYWISE_BACKEND_URL ?? process.env.RELEASE_SMOKE_BASE_URL ?? "http://127.0.0.1:5000", "backend");
const frontendUrl = process.env.BUYWISE_FRONTEND_URL ? normalizeUrl(process.env.BUYWISE_FRONTEND_URL, "frontend") : null;
const post = async (route, body) => { const response = await fetch(`${base}${route}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) }); if (!response.ok) throw new Error(`${route} returned ${response.status}`); return response.json(); };
const health = await fetch(`${base}/health`); if (!health.ok) throw new Error("health check failed");
const ready = await fetch(`${base}/ready`); if (!ready.ok) throw new Error("readiness check failed");
const version = await fetch(`${base}/version`); if (!version.ok) throw new Error("version check failed");
const versionBody = await version.json(); if (typeof versionBody.version !== "string" || typeof versionBody.commit !== "string" || typeof versionBody.buildTime !== "string") throw new Error("unsafe release metadata");
if (frontendUrl) { const frontend = await fetch(frontendUrl); if (!frontend.ok) throw new Error("frontend check failed"); }
const recommendation = RecommendationResponseSchema.parse(await post("/api/recommendations", { query: "Best laptop under 70000 for coding and college" }));
if (recommendation.products.length < 2) throw new Error("recommendation smoke returned too few products");
const comparison = ComparisonResponseSchema.parse(await post("/api/comparisons", { products: recommendation.products.slice(0, 2), requirements: recommendation.requirements }));
const advisorRequest = { originalQuery: recommendation.query, requirements: recommendation.requirements, products: recommendation.products.slice(0, 5), selectedProductIds: [], recommendationExplanation: recommendation.explanation, comparison, history: [], message: "Is 16 GB memory enough for coding and college?", sessionId: null };
const advisor = AdvisorResponseSchema.parse(await post("/api/advisor", advisorRequest));
if (!advisor.reply || advisor.citations.length < 1) throw new Error("knowledge advisor smoke did not return grounded citations");
console.log("release smoke: health, readiness, recommendation, comparison, and cited advisor checks passed");

function normalizeUrl(value, label) {
  let parsed;
  try { parsed = new URL(value); } catch { throw new Error(`${label} URL must be HTTP(S)`); }
  if (!["http:", "https:"].includes(parsed.protocol) || parsed.username || parsed.password) throw new Error(`${label} URL must be a credential-free HTTP(S) URL`);
  return parsed.origin;
}
