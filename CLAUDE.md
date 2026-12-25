# BUYWISE

AI shopping assistant for India: describe a need, get a ranked shortlist with reasons,
trade-offs, comparison and follow-up answers. React, Express, Zod contracts (`shared/`),
LangGraph, Gemini and Ollama adapters. Plan: `docs/PLAN.md`.

## Rules

1. Delete nothing. Move old code to `legacy/`. Keep history. Never force push.
2. If the working copy has uncommitted changes, stop and say so first.
3. Work on `next`. Never push to `master`. Don't merge until told "merge".
4. Everything stays free. Never turn on billing. Stop cleanly at a limit.
5. API keys live only in `.env`. Never print, log or commit one. The owner pastes them in.
6. Never invent products, prices, ratings or results. Made-up products only in tests and labelled demo mode.
7. No scraping shop websites or Shopify `products.json`. Official sources only, following their terms.
8. Neutral wording about brands and sellers.
9. Reuse what exists. Don't rewrite working code. Add packages only when really needed.
10. Keep it simple enough to explain in an interview.
11. The owner is on Windows: give PowerShell commands.

## Catalog data rules

Cache price and availability for at most 10 minutes, in memory only. Keep product links exactly
as received. Never store, export or commit results. Never send them to a free-tier LLM.

## Commands

`npm run build:shared`, then `npm run typecheck`, `npm test`, `npm run test:e2e`.
