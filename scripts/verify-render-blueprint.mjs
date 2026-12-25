import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const file = path.join(root, "render.yaml");
if (!fs.existsSync(file)) throw new Error("render.yaml is missing");
const yaml = fs.readFileSync(file, "utf8");
const serviceNames = [...yaml.matchAll(/^\s{4}name:\s*([^\s]+)\s*$/gm)].map((match) => match[1]);
const requiredNames = ["buywise-api-staging", "buywise-web-staging"];
if (serviceNames.length !== 2 || requiredNames.some((name) => !serviceNames.includes(name))) throw new Error("Blueprint must define exactly the two staging services");
const blockFor = (key, nextKey) => {
  const start = yaml.indexOf(`      - key: ${key}`);
  const end = nextKey ? yaml.indexOf(`      - key: ${nextKey}`, start + 1) : yaml.length;
  return start >= 0 ? yaml.slice(start, end >= 0 ? end : yaml.length) : "";
};
const corsBlock = blockFor("CORS_ALLOWED_ORIGINS", "BUYWISE_RELEASE_VERSION");
const backendUrlBlock = blockFor("VITE_BACKEND_URL");
const checks = [
  [/name: buywise-api-staging[\s\S]*?runtime: docker/, "backend Docker service"],
  [/name: buywise-api-staging[\s\S]*?plan: free/, "backend staging plan"],
  [/name: buywise-api-staging[\s\S]*?region: singapore/, "Singapore backend region"],
  [/name: buywise-api-staging[\s\S]*?healthCheckPath: \/ready/, "backend readiness path"],
  [/dockerfilePath: \.\/Dockerfile\.backend/, "backend Dockerfile"],
  [/dockerContext: \./, "Docker context"],
  [/name: buywise-web-staging[\s\S]*?runtime: static/, "frontend static service"],
  [/staticPublishPath: \.\/frontend\/dist/, "frontend publish path"],
  [/VITE_DATA_MODE[\s\S]*?value: api/, "frontend API mode"],
  [/CORS_ALLOWED_ORIGINS[\s\S]*?fromService:[\s\S]*?name: buywise-web-staging[\s\S]*?envVarKey: RENDER_EXTERNAL_URL/, "cross-service CORS"],
  [/VITE_BACKEND_URL[\s\S]*?fromService:[\s\S]*?name: buywise-api-staging[\s\S]*?envVarKey: RENDER_EXTERNAL_URL/, "cross-service backend URL"],
  [/ALLOW_MOCK_PROVIDERS_IN_PRODUCTION[\s\S]*?value: ["']?true/, "explicit smoke mock permission"],
  [/key: PRODUCT_SOURCE_PROVIDERS\s+value: shopify_catalog\s/, "real product source only"],
  [/key: SHOPIFY_CLIENT_ID\s+sync: false/, "Shopify client ID entered in the dashboard"],
  [/key: SHOPIFY_CLIENT_SECRET\s+sync: false/, "Shopify client secret entered in the dashboard"],
  [/key: REQUIREMENT_LLM_PROVIDER\s+value: gemini\s/, "Gemini reads requests"],
  [/autoDeployTrigger: off/g, "auto deploy disabled"]
];
for (const [pattern, label] of checks) if (!pattern.test(yaml)) throw new Error(`missing ${label}`);
if (/property\s*:/.test(corsBlock) || /property\s*:/.test(backendUrlBlock)) throw new Error("browser-facing service references must not use property");
if (!/fromService:\s*\n\s+type: web\s*\n\s+name: buywise-web-staging\s*\n\s+envVarKey: RENDER_EXTERNAL_URL/.test(corsBlock)) throw new Error("CORS must use the frontend RENDER_EXTERNAL_URL reference");
if (!/fromService:\s*\n\s+type: web\s*\n\s+name: buywise-api-staging\s*\n\s+envVarKey: RENDER_EXTERNAL_URL/.test(backendUrlBlock)) throw new Error("frontend API URL must use the backend RENDER_EXTERNAL_URL reference");
if (/localhost|127\.0\.0\.1/i.test(yaml)) throw new Error("production Blueprint must not contain localhost URLs");
for (const forbidden of [/onrender\.com/i, /redis/i, /postgres/i, /database/i, /:\s*\*\s*$/m, /SERPAPI_API_KEY\s*:/i]) if (forbidden.test(yaml)) throw new Error(`forbidden Blueprint content matched ${forbidden}`);
// The Gemini key may only be named, to be typed into Render's dashboard.
const geminiMentions = [...yaml.matchAll(/GEMINI_API_KEY[^\n]*\n?[^\n]*/g)];
if (geminiMentions.length !== 1 || !/^GEMINI_API_KEY\s*\r?\n\s+sync: false$/.test(geminiMentions[0][0].trimEnd())) throw new Error("GEMINI_API_KEY must appear once, with sync: false and no value");
if ((yaml.match(/autoDeployTrigger: off/g) ?? []).length !== 2) throw new Error("both services must disable automatic deploys");
if (!fs.existsSync(path.join(root, "Dockerfile.backend")) || !fs.existsSync(path.join(root, "frontend"))) throw new Error("Blueprint build paths are missing");
console.log("Render Blueprint verification: passed");
