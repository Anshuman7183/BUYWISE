// Runs the unseen questions once through the demo server, with Gemini reading. Build first: npm run build.
// Usage: node eval/run-unseen.js. Writes eval/RESULTS-unseen.md.
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const PORT = "5056";
const GAP_MS = 5000; // 12 calls a minute
const root = path.join(__dirname, "..");
const out = path.join(__dirname, "RESULTS-unseen.md");
const sleep = (ms) => new Promise((done) => setTimeout(done, ms));
const rows = fs.readFileSync(path.join(__dirname, "questions-unseen.csv"), "utf8").trim().split(/\r?\n/).slice(1).map((line) => {
  const cells = [...line.matchAll(/("(?:[^"]*)"|[^,]*)(,|$)/g)].slice(0, 8).map((match) => match[1].replace(/^"|"$/g, ""));
  const [id, question, expected, budget, words, min, max, expect] = cells;
  return { id: Number(id), question, expected, budget, words: words ? words.split("|") : [], min: min ? Number(min) : null, max, expect };
});

async function main() {
  if (fs.existsSync(out)) throw new Error("RESULTS-unseen.md already exists. This set is run once.");
  const server = spawn(process.execPath, ["dist/index.js"], {
    cwd: path.join(root, "backend"), stdio: "ignore",
    env: { ...process.env, PORT, PRODUCT_SOURCE_PROVIDERS: "mock", REQUIREMENT_LLM_PROVIDER: "gemini", GEMINI_MODEL: "gemini-3.5-flash-lite", EXPLANATION_LLM_PROVIDER: "mock", ADVISOR_LLM_PROVIDER: "mock", ADVISOR_MEMORY_PROVIDER: "none", RATE_LIMIT_PER_MINUTE: "1000" }
  });
  let retried = 0, calls = 0;
  const answers = [];
  try {
    for (let i = 0; i < 40; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/ready`)).ok) break; } catch {} await sleep(500); }
    for (const row of rows) {
      let body;
      for (let attempt = 0; attempt < 3; attempt++) {
        if (calls) await sleep(GAP_MS);
        calls += 1;
        if (attempt) retried += 1;
        const response = await fetch(`http://127.0.0.1:${PORT}/api/recommendations`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: row.question }) });
        body = response.ok ? await response.json() : null;
        if (body?.reader === "gemini") break;
      }
      answers.push({ row, body });
      console.log(row.id, body ? body.reader : "failed");
    }
  } finally { server.kill(); }
  fs.writeFileSync(path.join(__dirname, "unseen-answers.local.json"), JSON.stringify(answers, null, 1));
  report(answers, retried);
}

function report(answers, retried) {
  const totals = { product: [0, 0], budget: [0, 0], declined: [0, 0] };
  const mark = (key, good) => { totals[key][1] += 1; totals[key][0] += good ? 1 : 0; };
  const misses = [], table = [], fellBack = answers.filter(({ body }) => body?.reader !== "gemini");
  for (const { row, body } of answers) {
    if (body?.reader !== "gemini") { misses.push(`- ${row.id}. "${row.question}": Gemini did not answer after 3 tries, so it is not scored`); continue; }
    const terms = body.requirements.productTerms ?? [];
    const { min, max } = body.requirements.budget;
    const shown = body.products.length + (body.closeMatches?.length ?? 0) + (body.slightlyOverBudget?.length ?? 0);
    const problems = [];
    if (row.words.length) {
      const right = row.words.some((word) => terms.some((term) => new RegExp(`(^|[^a-z])${word}(s|es)?([^a-z]|$)`, "i").test(term)));
      mark("product", right);
      if (!right) problems.push(`product read as "${terms[0] ?? "none"}", expected ${row.expected}`);
      const [low, high] = row.max.split("-").map(Number);
      // "around 3000" allows a range of maximums, and says nothing about a minimum.
      const fits = high ? max !== null && max >= low && max <= high : max === low && min === row.min;
      mark("budget", fits);
      if (!fits) problems.push(`budget read as ${min ?? "none"} to ${max ?? "none"}, expected ${row.budget}`);
    }
    if (row.expect === "decline" || row.expect === "too-low") {
      mark("declined", shown === 0);
      if (shown) problems.push(`showed ${shown} products instead of declining`);
    }
    const page = shown ? `showed ${shown} samples` : body.demoExamples ? "said the demo doesn't cover it" : "recommended nothing";
    table.push(`| ${row.id} | ${row.question.replace(/\|/g, "\\|")} | ${terms[0] ?? "none"} | ${min ?? ""}${min !== null || max !== null ? " to " : "none"}${max ?? ""} | ${page} |`);
    if (problems.length) misses.push(`- ${row.id}. "${row.question}": ${problems.join("; ")}`);
  }
  const score = ([good, total]) => `${good} of ${total}`;
  fs.writeFileSync(out, [
    "# Unseen questions", "",
    `Run once on ${new Date().toISOString().slice(0, 10)} with gemini-3.5-flash-lite, in demo mode. The 20 questions were written by an outside AI reviewer and not seen while building.`,
    "No prompt, rule or expected answer was changed afterwards.", "",
    `Retried calls: ${retried}. Questions Gemini never answered: ${fellBack.length}.`, "",
    "| Measure | Score |", "|---|---|",
    `| Right product | ${score(totals.product)} |`, `| Right budget | ${score(totals.budget)} |`, `| Declined when it should | ${score(totals.declined)} |`, "",
    "How it is scored: a product is right if one of the words read for it is in the accepted words in [questions-unseen.csv](questions-unseen.csv). Product and budget are scored for the 15 shopping questions. \"Declined\" covers the 5 non-shopping questions and the ₹500 laptop.", "",
    "## Misses", "", ...(misses.length ? misses : ["None."]), "",
    "## Every answer", "", "| # | Question | Product read | Budget read | The page |", "|---|---|---|---|---|", ...table, ""
  ].join("\n"));
  console.log(fs.readFileSync(out, "utf8"));
}
main().catch((error) => { console.error(error.message); process.exit(1); });
