// Scores BUYWISE's request readers. Build first: npm run build.
// Usage: node eval/run.js [main|new|dev] [--gemini] [--limit=N]. Saves scores only, never catalog data.
// --gemini also scores Gemini, spaced to stay inside the free limit. Gemini sees only the question.
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const args = process.argv.slice(2);
const set = args.find((arg) => !arg.startsWith("--")) ?? "main";
const useGemini = args.includes("--gemini");
const ids = args.find((arg) => arg.startsWith("--ids="))?.slice(6).split(",").map(Number); // a few questions only
const limit = ids ? ids.length : Number(args.find((arg) => arg.startsWith("--limit="))?.slice(8) ?? Infinity);
const suffix = set === "main" ? "" : `-${set}`;
const model = "gemini-3.5-flash-lite";
const GEMINI_GAP_MS = 5000;

Object.assign(process.env, { PRODUCT_SOURCE_PROVIDERS: "shopify_catalog", SERP_API_KEY: "", GEMINI_MODEL: model });
const dist = path.join(__dirname, "../backend/dist/");
const { env } = require(dist + "config/env");
const { ProductPipelineService } = require(dist + "productPipeline");
const { createConfiguredProductSources, ProductSourceOrchestrator } = require(dist + "productSources");
const { MockLLMProvider } = require(dist + "llm/providers/mockProvider");
const { GeminiLLMProvider } = require(dist + "llm/providers/geminiProvider");
const { buildRequirementPrompt } = require(dist + "llm/requirementPrompt");

const rows = fs.readFileSync(path.join(__dirname, `questions${suffix}.csv`), "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
  const [, id, question, words, min, max, checked] = /^(\d+),"?(.*?)"?,([^,]*),([^,]*),([^,]*),([^,]*)$/.exec(line);
  return { id: Number(id), question, words: words === "NONE" ? null : words.split("|"), min: min ? Number(min) : null, max: max ? Number(max) : null, checked: Boolean(checked.trim()) };
}).filter((row) => !ids || ids.includes(row.id)).slice(0, limit);

const percent = (good, total) => (total ? `${((good / total) * 100).toFixed(1)}% (${good}/${total})` : "not measured");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

// Successful Gemini readings of these test questions, so a rerun doesn't spend quota again.
const cacheFile = path.join(__dirname, "gemini-cache.local.json");
const cache = fs.existsSync(cacheFile) ? JSON.parse(fs.readFileSync(cacheFile, "utf8")) : {};
let failuresInARow = 0;
async function readWithGemini(gemini, question) {
  const key = crypto.createHash("sha256").update(model + buildRequirementPrompt(question)).digest("hex");
  if (cache[key]) return { requirements: cache[key] };
  if (failuresInARow >= 5) return { error: "stopped after 5 failures in a row" };
  await sleep(GEMINI_GAP_MS);
  try {
    cache[key] = await gemini.parseRequirements(question);
    fs.writeFileSync(cacheFile, JSON.stringify(cache));
    failuresInARow = 0;
    return { requirements: cache[key] };
  } catch (error) {
    failuresInARow += 1;
    return { error: error.code ?? "failed" };
  }
}

const emptyScore = () => ({ read: [0, 0], product: [0, 0], refuse: [0, 0], answered: [0, 0], kind: [0, 0], budget: [0, 0], facts: [0, 0], failures: [], counted: 0 });
const count = (pair, good) => { pair[1] += 1; pair[0] += good ? 1 : 0; };
const labels = [["read", "Read the budget correctly"], ["product", "Read the product correctly"], ["refuse", "Declined when it should"], ["answered", "Gave an answer when it could"], ["kind", "Right kind of product (title check)"], ["budget", "Inside the expected budget"], ["facts", "Price and link unchanged from the source"]];

(async () => {
  if (!env.SHOPIFY_AGENT_PROFILE_URL) throw new Error("Set SHOPIFY_AGENT_PROFILE_URL in backend/.env first.");
  if (useGemini && !env.GEMINI_API_KEY) throw new Error("Set GEMINI_API_KEY in backend/.env first.");
  // Keep what the source returned, in memory only, to check that nothing was altered.
  let seen = new Map();
  const sources = createConfiguredProductSources().sources.map((source) => ({
    name: source.name,
    async search(request, options) {
      const result = await source.search(request, options);
      for (const item of result.products) seen.set(item.productPageUrl, item.price);
      return result;
    }
  }));
  const pipeline = new ProductPipelineService({ orchestrator: new ProductSourceOrchestrator(sources) });
  const rules = new MockLLMProvider();
  const gemini = new GeminiLLMProvider({ apiKey: env.GEMINI_API_KEY, model });
  const scores = { "Word rules": emptyScore(), ...(useGemini ? { Gemini: emptyScore() } : {}) };
  const fallbacks = [];

  async function grade(score, row, requirements) {
    seen = new Map();
    const result = await pipeline.process({ query: row.question, requirements });
    const shown = result.records.map((record) => record.product);
    const problems = [];
    score.counted += 1;
    if (!row.words) {
      count(score.refuse, shown.length === 0);
      if (shown.length) problems.push(`recommended ${shown.length} instead of declining`);
    } else {
      const { min, max } = requirements.budget;
      const readRight = min === row.min && max === row.max;
      const term = requirements.productTerms?.[0] ?? "";
      const productRight = row.words.some((word) => requirements.productTerms?.some((item) => item.toLowerCase().includes(word)));
      count(score.read, readRight); count(score.product, productRight);
      if (!readRight) problems.push(`budget read as ${min ?? "none"} to ${max ?? "none"}`);
      if (!productRight) problems.push(`product read as "${term}"`);
      if (result.status === "failed") problems.push("source failed, answer not scored");
      else {
        count(score.answered, shown.length > 0);
        if (!shown.length) problems.push("no answer");
        let wrong = 0, outside = 0;
        for (const product of shown) {
          const rightKind = row.words.some((word) => product.title.toLowerCase().includes(word));
          const inside = product.price !== null && (row.min === null || product.price >= row.min) && (row.max === null || product.price <= row.max);
          count(score.kind, rightKind); wrong += rightKind ? 0 : 1;
          count(score.budget, inside); outside += inside ? 0 : 1;
          count(score.facts, seen.get(product.productUrl) === product.price);
        }
        if (wrong) problems.push(`${wrong} wrong kind`);
        if (outside) problems.push(`${outside} outside budget`);
      }
    }
    if (problems.length) score.failures.push(`- ${row.id}. "${row.question}": ${problems.join(", ")}`);
    await sleep(1000);
    return problems.join(", ") || "ok";
  }

  for (const row of rows) {
    let line = `${row.id} rules: ${await grade(scores["Word rules"], row, await rules.parseRequirements(row.question))}`;
    if (useGemini) {
      const reading = await readWithGemini(gemini, row.question);
      if (reading.error) { fallbacks.push(`- ${row.id}. "${row.question}": ${reading.error}`); line += ` | gemini: fell back (${reading.error})`; }
      else line += ` | gemini: ${await grade(scores.Gemini, row, reading.requirements)}`;
    }
    console.log(line);
  }

  const names = Object.keys(scores);
  const unchecked = rows.filter((row) => !row.checked).length;
  const report = [
    "# BUYWISE scores", "",
    `Run: ${new Date().toISOString().slice(0, 10)}, ${rows.length} questions.`,
    "**Development score:** the questions were seen while the readers were being built.",
    unchecked ? `${unchecked} expected answers have not been checked by hand.` : "All expected answers were checked by hand.",
    ...(useGemini ? [`Gemini (${model}) answered ${scores.Gemini.counted} of ${rows.length}. ${fallbacks.length} fell back to the rules and are not counted as Gemini results.`] : []),
    "", `| Measure | ${names.join(" | ")} |`, `|---|${names.map(() => "---|").join("")}`,
    ...labels.map(([key, label]) => `| ${label} | ${names.map((name) => percent(...scores[name][key])).join(" | ")} |`),
    ...names.flatMap((name) => ["", `## Failures: ${name}`, "", ...(scores[name].failures.length ? scores[name].failures : ["None."])]),
    ...(fallbacks.length ? ["", "## Gemini fallbacks", "", ...fallbacks] : []), ""
  ].join("\n");
  const file = path.join(__dirname, limit === Infinity ? `RESULTS${suffix}.md` : "sample-results.local.md");
  fs.writeFileSync(file, report);
  console.log("\n" + report);
})();
