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

100 shopping questions with expected answers checked by hand, using the local request parser and
the live catalog ([questions](eval/questions.csv), [results](eval/RESULTS.md)):

| Measure | First run | Now |
| --- | --- | --- |
| Declined when it should | 59.4% (19/32) | 100% (32/32) |
| Gave an answer when it could | 100% | 100% |
| Right kind of product (title check) | 99.8% | 99.8% |
| Inside the budget | 100% | 100% |

The rules were changed after seeing the failures, so "Now" is not a fair estimate for new questions.
The title check only looks for the product word, so it does not measure whether a product is any good.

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

- Real products: `PRODUCT_SOURCE_PROVIDERS=shopify_catalog`. No key is needed for local use; production
  needs a free `SHOPIFY_CLIENT_ID` and `SHOPIFY_CLIENT_SECRET`.
- Better understanding of requests: set `GEMINI_API_KEY` from
  [Google AI Studio](https://aistudio.google.com/api-keys), and remove any
  `REQUIREMENT_LLM_PROVIDER=mock` or `LLM_PROVIDER=mock` line.

## How it works

The request is turned into requirements (Gemini, or local rules). Product sources are searched,
results are normalised, deduplicated and ranked, and then filtered for match and budget. The React
app and the Express API share Zod contracts in `shared/`.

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
- The local parser works from word lists and simple rules. It can treat a non-shopping request as a
  product ("write me a poem", "cheap flight to Goa"), and unusual phrasing may be misread.
- The minimum sensible budgets (for example ₹8,000 for a laptop) are rules of thumb for a few products.
- Signing in to Shopify is tested with a fake server only, not yet with real credentials.
- With free-tier Gemini, Google may use your request text to improve its products. Don't type anything private.
  Catalog results are never sent to Gemini.
- No accounts and no purchases: you buy on the seller's site.

More: [roadmap](ROADMAP.md), [runtime](docs/production_runtime.md), [deployment](docs/deployment_architecture.md).
