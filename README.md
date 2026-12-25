# BUYWISE

A shopping assistant for India. Describe what you need ("mixer grinder under 3000") and get a
ranked shortlist with reasons, trade-offs, comparison and follow-up answers.

First prototype (June 2026): [Product-Recommendation-Bot](https://github.com/Anshuman7183/Product-Recommendation-Bot)

## Status

Not deployed yet: there is no public website.

- Real products come from [Shopify's Global Catalog](https://shopify.dev/docs/agents/catalog/global-catalog):
  seller, price in INR, time checked and a link for each one.
- The maximum budget is a limit. Products up to 10% over are listed separately.
- If nothing suitable is found, or the search fails, it says so. It never swaps in demo products.
- Limits per visitor and per day protect the free quotas.

## Measured

Development scores: the questions were seen while the readers were being built, so they are not an
estimate for new questions.

| Set | Measure | Word rules | Gemini |
| --- | --- | --- | --- |
| [100 questions](eval/questions.csv), checked by hand ([results](eval/RESULTS.md)) | Declined when it should | 100% (32/32) | 93.8% (30/32) |
| | Gave an answer when it could | 100% (68/68) | 95.6% (65/68) |
| [34 Hindi, Hinglish, typo and off-topic](eval/questions-dev.csv) ([results](eval/RESULTS-dev.md)) | Read the product correctly | 68.2% (15/22) | 100% (22/22) |
| | Gave an answer when it could | 59.1% (13/22) | 95.5% (21/22) |
| [20 more](eval/questions-new.csv) ([results](eval/RESULTS-new.md)) | Gave an answer when it could | 87.5% (7/8) | 100% (8/8) |

The word rules score highly on the first set because they were adjusted to it: their first run declined
only 59.4% of the time when it should have. The title check only looks for the product word, so it
does not measure whether a product is any good.

## Run it (PowerShell)

```powershell
npm install; npm --prefix shared install; npm --prefix backend install; npm --prefix frontend install
npm run build:shared
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
npm --prefix backend run dev      # first terminal
npm --prefix frontend run dev     # second terminal
```

Open http://localhost:5173. With no keys it starts in demo mode.

In `backend/.env`:

- Real products: `PRODUCT_SOURCE_PROVIDERS=shopify_catalog`. Local use also needs
  `SHOPIFY_AGENT_PROFILE_URL` (copy it from `backend/.env.example`), but no key.
- Better understanding of requests: set `GEMINI_API_KEY` from
  [Google AI Studio](https://aistudio.google.com/api-keys), and remove any
  `REQUIREMENT_LLM_PROVIDER=mock` or `LLM_PROVIDER=mock` line. To score it:
  `npm run build; node eval/run.js main --gemini`.

## How it works

1. Gemini reads the request (English, Hindi or Hinglish) into a product, a budget and requirements.
2. If Gemini fails or hits its limit, simple word rules read it instead, and the page says so.
3. If no product was asked for, nothing is searched or recommended.
4. Products are fetched, normalised, deduplicated and ranked, then filtered for match and budget.

The React app and the Express API share Zod contracts in `shared/`.

## Checks

```powershell
npm run typecheck
npm test            # backend and frontend, no keys needed
npm run test:e2e    # 7 browser scenarios in demo mode
```

On Windows the browser test runner can hang after it finishes; press Ctrl+C once all 7 have passed.

## Limits

- Matching reads product titles, so brand, size and features are not strictly enforced.
- Detailed scoring and the buying guide cover laptops only.
- Laptop listings from the catalog can be poor, including used machines.
- Gemini can put a broad word first ("ring" for "gold ring"), which gives wrong or empty results.
- The backup word rules handle plain English best. They miss most Hinglish and Hindi phrasing.
- The minimum sensible budgets (for example ₹8,000 for a laptop) are rules of thumb for a few products.
- **Real products can't go live yet.** Shopify says production traffic must be authenticated. A client
  ID needs photo ID and fingerprint checks, which we don't have. Signed requests did not count: in three
  attempts the catalog accepted a deliberately broken signature just like a correct one. So in
  production without a client ID, BUYWISE says the search isn't working.
- The client ID sign-in code is tested with a fake server only.
- With free-tier Gemini, Google may use your request text to improve its products. Don't type anything private.
  Catalog results are never sent to Gemini.
- No accounts and no purchases: you buy on the seller's site.

More: [roadmap](ROADMAP.md), [runtime](docs/production_runtime.md), [deployment](docs/deployment_architecture.md).
