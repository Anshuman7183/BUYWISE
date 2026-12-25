# BUYWISE

[![CI](https://github.com/Anshuman7183/BUYWISE/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Anshuman7183/BUYWISE/actions/workflows/ci.yml)

**[Live demo](https://buywise-web-staging.onrender.com)** · [Test results](eval/RESULTS-unseen.md) · [Design decisions](docs/INTERVIEW.md) · [Deploy guide](docs/DEPLOY.md) · [Roadmap](ROADMAP.md)

The demo is on free hosting, so the first search after a quiet spell can take about a minute.

A shopping assistant for India. Type a request the way you'd say it, in English, Hindi or Hinglish
("mummy ke liye 5000 ke andar mixer grinder"), and get a ranked shortlist with a reason and a trade-off
for every option.

![Results for "laptop under 70000 for coding", with a top pick and a best value option](docs/screenshots/results-1280-screen.png)

**This is a labelled demo.** Gemini reads your request live. The products are samples: 150 made-up products
in 15 categories, with no real brands, shops, ratings or buy links ([file](shared/fixtures/sample-products.json)).
It runs on Render's free plan.

## Try it

| Type this | What it shows |
| --- | --- |
| `laptop under 70000 for coding` | A top pick, a best value option and the reason for each |
| `mummy ke liye 5000 ke andar mixer grinder` | A Hinglish request read into a product and a budget |
| `guitar for beginners` | A plain "no samples for that" instead of a substitute |
| `write me a poem` | Nothing recommended, because no product was asked for |

| Home | Results |
| --- | --- |
| <img src="docs/screenshots/home-375-screen.png" width="300" alt="Home page on a phone"> | <img src="docs/screenshots/results-375-screen.png" width="300" alt="Results on a phone"> |

## Built with

| Part | Tools |
| --- | --- |
| Website | React, TypeScript, Vite, Tailwind CSS |
| API | Node.js, Express, TypeScript, Zod contracts shared with the website |
| Reading requests | Google Gemini (free tier), with word rules as the backup |
| Checks | Vitest, Playwright, GitHub Actions |
| Hosting | Render (Docker API and static site) |

## How it works

1. **Read.** Gemini turns the sentence into a product, a budget and must-haves. If it fails or hits its
   free limit, simple word rules read it instead, and the page says so.
2. **Check.** Options over budget or missing a must-have are kept out of the ranking. If no product was
   asked for, nothing is recommended. Demo results also link to the
   ordinary search pages of real shops, built only from what was read. BUYWISE does not check those results.
3. **Rank.** Plain code compares the specs you asked about. If the top pick costs more than twice the
   cheapest match, a "Best value" option is shown beside it. Wishes the data can't check are listed.

The React app and the Express API share Zod contracts and the sample catalogue in `shared/`.

## Measured

**Unseen questions:** 20 questions written by an outside AI reviewer and not seen while building, run once with
Gemini in demo mode ([questions](eval/questions-unseen.csv), [every answer](eval/RESULTS-unseen.md)).

| Measure | Score |
| --- | --- |
| Right product | 15 of 15 |
| Right budget | 15 of 15 |
| Declined when it should | 6 of 6 |

It is a small set and scores how requests are read, not how products are ranked. One shortlist was wrong: "more
than 5 kg" was treated as exactly 5 kg.

**Development scores:** these questions were seen while the readers were being built, so they are not an estimate
for new questions. Scored against the live Shopify catalog, not the samples.

| Set | Measure | Word rules | Gemini |
| --- | --- | --- | --- |
| [100 questions](eval/questions.csv) with expected answers ([results](eval/RESULTS.md)) | Declined when it should | 100% (32/32) | 100% (31/31) |
| | Gave an answer when it could | 100% (68/68) | 95.5% (63/66) |
| [34 Hindi, Hinglish, typo and off-topic](eval/questions-dev.csv) ([results](eval/RESULTS-dev.md)) | Read the product correctly | 68.2% (15/22) | 100% (21/21) |
| | Gave an answer when it could | 54.5% (12/22) | 95.2% (20/21) |
| [20 more](eval/questions-new.csv) ([results](eval/RESULTS-new.md)) | Gave an answer when it could | 87.5% (7/8) | 87.5% (7/8) |

Gemini columns leave out the 4 of 154 calls that failed and fell back to the rules. The word rules score
highly on the first set because they were adjusted to it: their first run declined only 59.4% of the
time when it should have. The title check only looks for the product word, not whether a product is good.

The ranking and the word rules have changed since these runs, and the full set was not run again.

## Run it (PowerShell)

```powershell
npm install; npm --prefix shared install; npm --prefix backend install; npm --prefix frontend install
npm run build:shared
Copy-Item backend/.env.example backend/.env
```

First window:

```powershell
npm --prefix backend run dev
```

Second window:

```powershell
$env:VITE_DATA_MODE="api"; $env:VITE_BACKEND_URL="http://localhost:5000"
npm --prefix frontend run dev
```

Open http://localhost:5173. With no keys, the word rules read your request. For Gemini, put `GEMINI_API_KEY`
(free, from [Google AI Studio](https://aistudio.google.com/api-keys)) and `REQUIREMENT_LLM_PROVIDER=gemini`
in `backend/.env`.

Real products, on your own computer only: set `PRODUCT_SOURCE_PROVIDERS=shopify_catalog` and
`SHOPIFY_AGENT_PROFILE_URL` in `backend/.env`, and `$env:VITE_PRODUCT_DATA="live"` for the frontend.

## Checks

```powershell
npm run typecheck
npm test                  # backend and frontend, no keys needed
npm run test:e2e          # 7 browser scenarios; close both windows first
node e2e/screenshots.js   # remakes docs/screenshots; needs both windows running
```

On Windows the browser test can hang after it finishes. Press Ctrl+C once all 7 have passed.

## Limits

- **Real products aren't on a public site.** Shopify requires authenticated access for production, and its
  client ID needs photo ID and fingerprint checks. See [what failed](docs/INTERVIEW.md#what-failed).
- Must-haves are strict in the demo, where every sample has comparable specs. Live listings mostly don't, so there
  they are not strictly enforced, and listings can include used machines.
- The word rules handle plain English best and miss most Hinglish and Hindi.
- "Too low a budget" uses Gemini's rough estimate or a rule of thumb, and either can be wrong.
- On the free tier, Google may use your request text to improve its products. Don't type anything private.
  Product results are never sent to Gemini to read a request.
- No accounts and no purchases.

First prototype (June 2026): [Product-Recommendation-Bot](https://github.com/Anshuman7183/Product-Recommendation-Bot)

## Author

[Anshuman Anand Nayak](https://github.com/Anshuman7183). Built with Claude Code as my coding assistant.
