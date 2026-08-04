import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const file = path.join(root, "render.yaml");
if (!fs.existsSync(file)) throw new Error("render.yaml is missing");
const yaml = fs.readFileSync(file, "utf8");
const serviceNames = [...yaml.matchAll(/^\s{4}name:\s*([^\s]+)\s*$/gm)].map((match) => match[1]);
const requiredNames = ["buywise-api-staging", "buywise-web-staging"];
if (serviceNames.length !== 2 || requiredNames.some((name) => !serviceNames.includes(name))) throw new Error("Blueprint must define exactly the two staging services");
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
  [/CORS_ALLOWED_ORIGINS[\s\S]*?fromService:[\s\S]*?name: buywise-web-staging[\s\S]*?property: url/, "cross-service CORS"],
  [/VITE_BACKEND_URL[\s\S]*?fromService:[\s\S]*?name: buywise-api-staging[\s\S]*?property: url/, "cross-service backend URL"],
  [/ALLOW_MOCK_PROVIDERS_IN_PRODUCTION[\s\S]*?value: ["']?true/, "explicit smoke mock permission"],
  [/autoDeployTrigger: off/g, "auto deploy disabled"]
];
for (const [pattern, label] of checks) if (!pattern.test(yaml)) throw new Error(`missing ${label}`);
for (const forbidden of [/onrender\.com/i, /redis/i, /postgres/i, /database/i, /:\s*\*\s*$/m, /GEMINI_API_KEY\s*:/i, /SERPAPI_API_KEY\s*:/i]) if (forbidden.test(yaml)) throw new Error(`forbidden Blueprint content matched ${forbidden}`);
if ((yaml.match(/autoDeployTrigger: off/g) ?? []).length !== 2) throw new Error("both services must disable automatic deploys");
if (!fs.existsSync(path.join(root, "Dockerfile.backend")) || !fs.existsSync(path.join(root, "frontend"))) throw new Error("Blueprint build paths are missing");
console.log("Render Blueprint verification: passed");
