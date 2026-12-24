// Scores BUYWISE on eval/questions.csv. Build first: npm run build.
// Usage: node eval/run.js [how many], or node eval/run.js 20 new for the second set. Saves scores only, never catalog data.
const fs = require("node:fs");
const path = require("node:path");

Object.assign(process.env, { PRODUCT_SOURCE_PROVIDERS: "shopify_catalog", SERP_API_KEY: "", REQUIREMENT_LLM_PROVIDER: "mock" });
const dist = path.join(__dirname, "../backend/dist/");
const { env } = require(dist + "config/env");
const { ProductPipelineService } = require(dist + "productPipeline");
const { createConfiguredProductSources, ProductSourceOrchestrator } = require(dist + "productSources");
const { MockLLMProvider } = require(dist + "llm/providers/mockProvider");

const suffix = process.argv[3] === "new" ? "-new" : "";
const rows = fs.readFileSync(path.join(__dirname, `questions${suffix}.csv`), "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
  const [, id, question, words, min, max, checked] = /^(\d+),"?(.*?)"?,([^,]*),([^,]*),([^,]*),([^,]*)$/.exec(line);
  return { id: Number(id), question, words: words === "NONE" ? null : words.split("|"), min: min ? Number(min) : null, max: max ? Number(max) : null, checked: Boolean(checked.trim()) };
});

const percent = (good, total) => (total ? `${((good / total) * 100).toFixed(1)}% (${good}/${total})` : "not measured");

(async () => {
  if (!env.SHOPIFY_AGENT_PROFILE_URL) throw new Error("Set SHOPIFY_AGENT_PROFILE_URL in backend/.env first.");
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
  const parser = new MockLLMProvider();
  const score = { kind: [0, 0], budget: [0, 0], facts: [0, 0], refuse: [0, 0], answered: [0, 0] };
  const failures = [];
  const selected = rows.slice(0, Number(process.argv[2] ?? rows.length));

  for (const row of selected) {
    seen = new Map();
    const result = await pipeline.process({ query: row.question, requirements: await parser.parseRequirements(row.question) });
    const shown = result.records.map((record) => record.product);
    const problems = [];
    if (!row.words) {
      score.refuse[1] += 1;
      if (shown.length === 0) score.refuse[0] += 1; else problems.push(`recommended ${shown.length} instead of declining`);
    } else if (result.status === "failed") {
      problems.push("source failed, not scored");
    } else {
      score.answered[1] += 1;
      if (shown.length) score.answered[0] += 1; else problems.push("no answer");
      let wrong = 0, outside = 0;
      for (const product of shown) {
        const rightKind = row.words.some((word) => product.title.toLowerCase().includes(word));
        const inside = product.price !== null && (row.min === null || product.price >= row.min) && (row.max === null || product.price <= row.max);
        score.kind[1] += 1; score.kind[0] += rightKind ? 1 : 0; wrong += rightKind ? 0 : 1;
        score.budget[1] += 1; score.budget[0] += inside ? 1 : 0; outside += inside ? 0 : 1;
        score.facts[1] += 1; score.facts[0] += seen.get(product.productUrl) === product.price ? 1 : 0;
      }
      if (wrong) problems.push(`${wrong} wrong kind`);
      if (outside) problems.push(`${outside} outside budget`);
    }
    if (problems.length) failures.push(`- ${row.id}. "${row.question}": ${problems.join(", ")}`);
    console.log(`${row.id}/${selected.length} ${problems.join(", ") || "ok"}`);
    await new Promise((done) => setTimeout(done, 1000));
  }

  const unchecked = selected.filter((row) => !row.checked).length;
  const report = [
    "# BUYWISE scores", "",
    `Run: ${new Date().toISOString().slice(0, 10)}, ${selected.length} questions, local request parser.`,
    unchecked ? `**Unverified: ${unchecked} expected answers have not been checked by hand.**` : "All expected answers were checked by hand.", "",
    "| Measure | Score |", "|---|---|",
    `| Right kind of product (title check) | ${percent(...score.kind)} |`,
    `| Inside the budget | ${percent(...score.budget)} |`,
    `| Price and link unchanged from the source | ${percent(...score.facts)} |`,
    `| Declined when it should | ${percent(...score.refuse)} |`,
    `| Gave an answer when it could | ${percent(...score.answered)} |`,
    "", "## Failures", "", ...(failures.length ? failures : ["None."]), ""
  ].join("\n");
  const file = path.join(__dirname, selected.length === rows.length ? `RESULTS${suffix}.md` : "sample-results.local.md");
  fs.writeFileSync(file, report);
  console.log("\n" + report);
})();
