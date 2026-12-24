# BUYWISE

A shopping assistant for India. Describe what you need ("mixer grinder under 3000") and get a
ranked shortlist with reasons, trade-offs, comparison and follow-up answers.

First prototype (June 2026): [Product-Recommendation-Bot](https://github.com/Anshuman7183/Product-Recommendation-Bot)

## Status

In development, not a live product. The staging site runs on made-up demo data.

- Real products come from [Shopify's Global Catalog](https://shopify.dev/docs/agents/catalog/global-catalog):
  seller, price in INR, time checked and a link for each one.
- The maximum budget is a limit. Products up to 10% over are listed separately.
- If nothing suitable is found, it says so.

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

- Real products: `PRODUCT_SOURCE_PROVIDERS=shopify_catalog` (no key needed).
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
- Without a Shopify client ID the catalog is shared and rate limited, which is not suitable for production.
- With free-tier Gemini, Google may use your request text to improve its products. Don't type anything private.
  Catalog results are never sent to Gemini.
- No accounts and no purchases: you buy on the seller's site.

More: [roadmap](ROADMAP.md), [runtime](docs/production_runtime.md), [deployment](docs/deployment_architecture.md).
