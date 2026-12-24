const { chromium } = require("playwright");
const { spawn, execFile } = require("node:child_process");
const { promisify } = require("node:util");
const assert = require("node:assert/strict");
let browser;

const FRONTEND = "http://127.0.0.1:5173";
const BACKEND = "http://127.0.0.1:5000";
const query = "Best laptop under ₹70000 for coding and college";
const allowed = new Set(["127.0.0.1", "localhost"]);
let backendService;
let frontendService;
const ownedTimers = new Set();
const execFileAsync = promisify(execFile);

const backendEnv = { PRODUCT_SOURCE_PROVIDERS: "mock", REQUIREMENT_LLM_PROVIDER: "mock", EXPLANATION_LLM_PROVIDER: "mock", ADVISOR_LLM_PROVIDER: "mock", ADVISOR_MEMORY_PROVIDER: "none", KNOWLEDGE_RETRIEVAL_MODE: "lexical", KNOWLEDGE_EMBEDDING_PROVIDER: "none", RATE_LIMIT_PER_MINUTE: "1000" };
const frontendEnv = { VITE_DATA_MODE: "api", VITE_BACKEND_URL: BACKEND };
function startService(command, cwd, env, port, label) { const comSpec = process.env.ComSpec || process.env.COMSPEC || "cmd.exe"; const child = spawn(comSpec, ["/d", "/s", "/c", command], { cwd, env: { ...process.env, ...env }, shell: false, stdio: "ignore", windowsHide: true }); const service = { child, pid: child.pid, port, label, exited: false, failed: false }; child.once("error", () => { service.failed = true; }); child.once("exit", () => { service.exited = true; }); child.unref(); return service; }
function delay(milliseconds) { return new Promise((resolve) => { const timer = setTimeout(() => { ownedTimers.delete(timer); resolve(); }, milliseconds); ownedTimers.add(timer); }); }
function clearOwnedTimers() { for (const timer of ownedTimers) clearTimeout(timer); ownedTimers.clear(); }
async function waitFor(url, service, timeout = 60000) { const started = Date.now(); while (Date.now() - started < timeout) { if (service?.failed) throw new Error(`${service.label} failed to start`); try { const response = await fetch(url); if (response.ok) return; } catch {} await delay(300); } throw new Error(`${service?.label || "local service"} readiness timed out`); }
function parseNetstatListenerPids(output, ports) { const allowedPorts = new Set(ports); const pids = new Set(); for (const line of output.split(/\r?\n/)) { const fields = line.trim().split(/\s+/); if (fields.length < 5 || fields[3] !== "LISTENING") continue; const match = fields[1].match(/:(\d+)$/); const port = match ? Number(match[1]) : null; const pid = Number(fields.at(-1)); if (allowedPorts.has(port) && Number.isInteger(pid) && pid > 0) pids.add(pid); } return [...pids]; }
async function runWindows(command, args, captureStdout = false) { try { const result = await execFileAsync(command, args, { windowsHide: true, timeout: 4000, maxBuffer: 65536, encoding: "utf8", stdio: captureStdout ? undefined : "ignore" }); return captureStdout ? result.stdout || "" : ""; } catch (error) { return captureStdout ? String(error.stdout || "") : ""; } }
async function listeningPids(port) { if (!Number.isInteger(port) || port <= 0 || port > 65535) return []; const output = await runWindows("netstat", ["-ano", "-p", "tcp"], true); return parseNetstatListenerPids(output, [port]); }
function networkGuard(page) { const external = []; page.on("request", (request) => { const url = new URL(request.url()); if (!["http:", "https:"].includes(url.protocol) || allowed.has(url.hostname)) return; external.push(url.hostname); }); return () => { if (external.length) throw new Error(`Unexpected external request host: ${external[0]}`); }; }
async function open() { const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }); const page = await context.newPage(); await page.route(`${BACKEND}/api/recommendations`, async (route) => { const response = await route.fetch(); const body = await response.json(); const localized = Array.isArray(body?.products) ? { ...body, products: body.products.map((product) => ({ ...product, imageUrl: null })) } : body; await route.fulfill({ response, json: localized }); }); const check = networkGuard(page); await page.goto(FRONTEND, { waitUntil: "domcontentloaded" }); return { context, page, check }; }
async function search(page, text = query) { await page.getByLabel("What are you shopping for?").fill(text); await page.getByRole("button", { name: "Find my options" }).click(); await page.getByRole("heading", { name: "Good options to start with" }).waitFor(); await page.locator("article.bw-product-card").first().waitFor(); }
async function ask(page, text) { const input = page.getByRole("textbox", { name: "Ask about these recommendations" }); await input.fill(text); await input.press("Enter"); }
function assistantMessages(page) { return page.getByRole("article", { name: "Assistant message" }); }
async function askAndGetAssistant(page, text) { const messages = assistantMessages(page); const nextIndex = await messages.count(); await ask(page, text); const message = messages.nth(nextIndex); await message.waitFor(); return message; }
async function citationDisclosures(message) { const disclosures = message.locator("details"); await disclosures.first().waitFor(); return disclosures; }
async function terminatePid(pid, force) { if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) return; const args = ["/pid", String(pid), "/t"]; if (force) args.push("/f"); await runWindows("taskkill", args); }
async function waitForPortClosed(url, timeout = 5000) { const started = Date.now(); while (Date.now() - started < timeout) { try { await fetch(url); } catch { return true; } await delay(100); } return false; }
async function terminateOwnedService(service, url) { if (!service) return { closed: true }; await terminatePid(service.pid, false); let closed = await waitForPortClosed(url, 1500); if (!closed) { await terminatePid(service.pid, true); closed = await waitForPortClosed(url, 2000); } if (!closed) { for (const pid of await listeningPids(service.port)) await terminatePid(pid, true); closed = await waitForPortClosed(url, 5000); } service.child.removeAllListeners(); service.child.unref(); service.child = null; return { closed }; }
async function cleanup() { clearOwnedTimers(); if (browser) { for (const context of browser.contexts()) await context.close(); await browser.close(); browser = undefined; } const frontend = await terminateOwnedService(frontendService, FRONTEND); frontendService = null; const backend = await terminateOwnedService(backendService, `${BACKEND}/health`); backendService = null; clearOwnedTimers(); if (!frontend.closed || !backend.closed) throw new Error("Owned local service cleanup failed"); return { frontend, backend }; }
function runNetstatParserSelfTest() { const text = "TCP 127.0.0.1:5000 0.0.0.0:0 LISTENING 11\nTCP 0.0.0.0:5173 0.0.0.0:0 LISTENING 12\nTCP [::]:5000 [::]:0 LISTENING 11\nTCP [::1]:5173 [::]:0 LISTENING 13\nTCP 127.0.0.1:5000 127.0.0.1:5555 ESTABLISHED 14\nTCP 127.0.0.1:3000 0.0.0.0:0 LISTENING 15\nmalformed"; assert.deepEqual(parseNetstatListenerPids(text, [5000, 5173]).sort((a, b) => a - b), [11, 12, 13]); assert.deepEqual(parseNetstatListenerPids("", [5000, 5173]), []); }
async function ensureTestPortsFree() { if ((await listeningPids(5000)).length || (await listeningPids(5173)).length) throw new Error("E2E_TEST_PORT_ALREADY_OCCUPIED"); }

async function main() {
  if (process.env.E2E_NETSTAT_SELF_TEST === "1") { runNetstatParserSelfTest(); return; }
  await ensureTestPortsFree();
  browser = await chromium.launch({ headless: true });
  backendService = startService("npm run dev", "backend", backendEnv, 5000, "Backend");
  frontendService = startService("npm run dev -- --host 127.0.0.1 --port 5173 --strictPort", "frontend", frontendEnv, 5173, "Frontend");
  await waitFor(`${BACKEND}/health`, backendService);
  await waitFor(FRONTEND, frontendService);
  const tests = [];

  tests.push(async () => { const { context, page, check } = await open(); try {
    await search(page); assert.equal(await page.locator("article.bw-product-card").count(), 2); await page.getByRole("heading", { name: "How these recommendations fit" }).waitFor();
    await page.locator("article.bw-product-card").first().getByRole("button", { name: /Add .*wishlist/ }).click(); await page.locator("article.bw-product-card").nth(0).getByRole("button", { name: "Compare" }).click(); await page.locator("article.bw-product-card").nth(1).getByRole("button", { name: "Compare" }).click(); await page.getByRole("button", { name: "Compare (2)" }).click(); await page.getByRole("heading", { name: "Comparison" }).waitFor();
    const productAnswer = await askAndGetAssistant(page, "Which one is cheaper?"); await productAnswer.getByText(/has the lowest supplied current price/).waitFor(); assert.equal(await productAnswer.locator("details").count(), 0);
    const memoryAnswer = await askAndGetAssistant(page, "Is 16 GB memory enough for coding and college?"); const details = await citationDisclosures(memoryAnswer); const summary = details.first().locator("summary"); await summary.waitFor(); await summary.press("Enter"); assert.equal(await details.first().getAttribute("open"), ""); await details.first().getByText(/internal guidance.*document version.*corpus version/i).waitFor(); assert.equal(await details.first().locator("a").count(), 0); check();
  } finally { await context.close(); } });

  tests.push(async () => { const { context, page, check } = await open(); try {
    await search(page); const memoryAnswer = await askAndGetAssistant(page, "Is 16 GB memory enough for coding and college?"); const memoryDetails = await citationDisclosures(memoryAnswer); await memoryAnswer.locator("summary").filter({ hasText: /memory|coding/i }).first().waitFor();
    const batteryAnswer = await askAndGetAssistant(page, "What should I check for battery life and portability?"); const batteryDetails = await citationDisclosures(batteryAnswer); await batteryAnswer.locator("summary").filter({ hasText: /battery|portability|carry/i }).first().waitFor(); assert.ok(await memoryDetails.count() > 0); assert.ok(await batteryDetails.count() > 0);
    const summary = memoryDetails.first().locator("summary"); await summary.press("Enter"); assert.equal(await memoryDetails.first().getAttribute("open"), ""); await summary.press("Enter"); assert.equal(await memoryDetails.first().getAttribute("open"), null); assert.equal(await memoryAnswer.locator("a").count(), 0); assert.equal(await batteryAnswer.locator("a").count(), 0); check();
  } finally { await context.close(); } });

  tests.push(async () => { const { context, page, check } = await open(); try { await search(page); const answer = await askAndGetAssistant(page, "What should I check for battery life and portability?"); await citationDisclosures(answer); await page.getByRole("button", { name: "Start new conversation" }).click(); assert.equal(await assistantMessages(page).count(), 0); await page.getByRole("heading", { name: "Good options to start with" }).waitFor(); check(); } finally { await context.close(); } });
  tests.push(async () => { const { context, page, check } = await open(); try { await search(page); const answer = await askAndGetAssistant(page, "Is 16 GB memory enough for coding and college?"); await citationDisclosures(answer); await page.getByLabel("What are you shopping for?").fill("Best laptop for battery portability"); await page.getByRole("button", { name: "Find my options" }).click(); await page.getByRole("heading", { name: "Good options to start with" }).waitFor(); assert.equal(await assistantMessages(page).count(), 0); assert.equal(await page.getByRole("heading", { name: "Comparison" }).count(), 0); check(); } finally { await context.close(); } });
  tests.push(async () => { const { context, page, check } = await open(); try { await search(page); let failed = false; await page.route("**/api/advisor", async (route) => { if (!failed) { failed = true; await route.fulfill({ status: 503, contentType: "application/json", body: JSON.stringify({ error: { code: "TEST_FAILURE", message: "Temporary advisor failure", requestId: "test", details: null } }) }); } else await route.continue(); }); await ask(page, "Which one is cheaper?"); await page.getByRole("alert").filter({ hasText: /Temporary advisor failure|backend/i }).waitFor(); assert.equal(await page.locator("article.bw-product-card").count(), 2); await page.unroute("**/api/advisor"); check(); } finally { await context.close(); } });
  tests.push(async () => { const { context, page, check } = await open(); try { await search(page); await page.route("**/api/advisor", (route) => route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ malformed: true }) })); await ask(page, "Which one is cheaper?"); await page.getByRole("alert").filter({ hasText: /malformed|advisor/i }).waitFor(); assert.equal(await assistantMessages(page).count(), 0); check(); } finally { await context.close(); } });
  tests.push(async () => { const { context, page, check } = await open(); try { for (const viewport of [{ width: 390, height: 844 }, { width: 1440, height: 900 }]) { await page.setViewportSize(viewport); await search(page); assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true); } check(); } finally { await context.close(); } });

  for (let index = 0; index < tests.length; index += 1) { await tests[index](); console.log(`E2E ${index + 1}/${tests.length}: passed`); }
}

let finalExitCode = 0;
main().catch((error) => { console.error(error.message); finalExitCode = 1; }).finally(async () => { try { await cleanup(); } catch (error) { console.error(error.message); finalExitCode = 1; } process.exit(finalExitCode); });
