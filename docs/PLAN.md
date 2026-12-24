# Plan

## Stage 1: trust and real products

- An unknown category returns nothing, never another category's products.
- The maximum budget is a limit. Up to 10% over is shown separately.
- Products that don't match the request are left out.
- Mock products are labelled "Demo data".
- The June routes are off and their code is in `legacy/`.
- `shopify_catalog` source using Shopify's Global Catalog.
- Gemini reads any everyday product when a key is present.
- CI runs type checks and tests on pull requests.

## Stage 2: prove it

- 100 real shopping questions with expected answers, checked by hand.
- Measure: right kind of product, inside the budget, no made-up facts, and an honest
  "I don't know" when it should.
- Publish the scores and failures, not the product data (catalog rules forbid redistribution).

## Stage 3: launch it

- A public website anyone can use, with a bolder and more interactive design.
- A friendly loading message while free hosting wakes up.
- Per-visitor limits so one person can't use up the free quota.
- Authenticated Catalog access. Shopify says not to use keyless requests for production traffic.
  Create an agent identity in the Shopify Dev Dashboard and confirm it is free before relying on it.

## Stage 4: go further

- Buying guides for more products.
- Review evidence with links.
- Questions in Hindi and Hinglish.
- Run the Sifarish shopping questions through BUYWISE and see how it does. The repositories stay separate.

## Known gaps after Stage 1

- Matching uses title rules: brand, size and features are not strictly enforced.
- Detailed scoring exists only for laptops, and catalog listings carry no structured specifications.
- Laptop results can be poor, including very cheap machines that appear to be used.
- The buying guide covers laptops only.
