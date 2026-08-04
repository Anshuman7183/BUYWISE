import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const fail = (message) => { console.error(`release verification failed: ${message}`); process.exitCode = 1; };
const required = ["shared/dist/index.js", "backend/dist/index.js", "backend/knowledge/manifest.json", "frontend/dist/index.html", "Dockerfile.backend", "Dockerfile.frontend", "compose.release.yml"];
for (const relative of required) if (!fs.existsSync(path.join(root, relative))) fail(`missing ${relative}`);
const backendDockerfile = fs.readFileSync(path.join(root, "Dockerfile.backend"), "utf8");
const sharedPackage = JSON.parse(fs.readFileSync(path.join(root, "shared/package.json"), "utf8"));
if (!/COPY --from=production-dependencies \/workspace\/shared\/node_modules \.\/node_modules\/@buywise\/contracts\/node_modules/.test(backendDockerfile)) fail("shared production dependencies must be packaged under @buywise/contracts");
if (/\/app\/shared\/node_modules|\.\/shared\/node_modules/.test(backendDockerfile)) fail("unreachable shared node_modules runtime copy remains");
if (!/COPY --from=build \/workspace\/shared\/package\.json \.\/node_modules\/@buywise\/contracts\/package\.json/.test(backendDockerfile)) fail("shared package metadata is missing from the runtime image");
if (!/COPY --from=build \/workspace\/shared\/dist \.\/node_modules\/@buywise\/contracts\/dist/.test(backendDockerfile)) fail("shared compiled output is missing from the runtime image");
if (Object.keys(sharedPackage.dependencies ?? {}).some((dependency) => !fs.existsSync(path.join(root, "shared/node_modules", dependency)))) fail("shared production dependencies are not installed locally");
if (!fs.existsSync(path.join(root, "shared/node_modules/zod"))) fail("shared runtime dependency zod is missing");
if (!/npm ci --omit=dev --prefix shared/.test(backendDockerfile) || !/npm ci --omit=dev --prefix backend/.test(backendDockerfile)) fail("production dependency stages must exclude dev dependencies");
for (const directory of [".", "backend", "frontend", "shared"]) {
  const npmCommand = process.platform === "win32" ? (process.env.ComSpec ?? "cmd.exe") : "npm";
  const npmArgs = process.platform === "win32" ? ["/d", "/s", "/c", "npm.cmd ls --depth=0"] : ["ls", "--depth=0"];
  const result = spawnSync(npmCommand, npmArgs, { cwd: path.join(root, directory), stdio: "ignore", windowsHide: true });
  if (result.status !== 0) fail(`invalid dependency tree in ${directory}`);
}
const runtime = await import(pathToFileURL(path.join(root, "backend/dist/config/runtime.js")));
const base = { NODE_ENV: "production", CORS_ALLOWED_ORIGINS: "http://127.0.0.1:5173", PRODUCT_SOURCE_PROVIDERS: "mock", REQUIREMENT_LLM_PROVIDER: "mock", EXPLANATION_LLM_PROVIDER: "mock", ADVISOR_LLM_PROVIDER: "mock", ADVISOR_MEMORY_PROVIDER: "none", KNOWLEDGE_RETRIEVAL_MODE: "lexical", KNOWLEDGE_EMBEDDING_PROVIDER: "none" };
try { runtime.resolveRuntimeConfiguration(base); fail("mock production configuration was accepted without opt-in"); } catch {}
runtime.resolveRuntimeConfiguration({ ...base, ALLOW_MOCK_PROVIDERS_IN_PRODUCTION: "true" });
const bundle = fs.readdirSync(path.join(root, "frontend/dist/assets")).filter((name) => name.endsWith(".js")).map((name) => fs.readFileSync(path.join(root, "frontend/dist/assets", name), "utf8")).join("\n");
for (const forbidden of [/example\.com\/images/i, /AIza[0-9A-Za-z_-]{20,}/, /[A-Z]:\\Users\\/i]) if (forbidden.test(bundle)) fail(`forbidden bundle content matched ${forbidden}`);
if (fs.readFileSync(path.join(root, "frontend/src/config/runtime.ts"), "utf8").includes("VITE_BACKEND_URL is required for production API mode")) console.log("frontend production URL guard: present");
console.log("release verification: deterministic checks passed");

function pathToFileURL(file) { return new URL(`file://${file.replaceAll("\\", "/")}`); }
