# Explaining BUYWISE

## In 60 seconds

"BUYWISE is a shopping assistant for India. You type what you need the way you'd say it, in English, Hindi or
Hinglish, with your budget. Gemini reads that sentence into structured data: the product, the budget and the
must-haves. From there it's ordinary code. It removes anything over budget or missing a must-have, ranks the
rest on the specs you asked about, and shows a real reason and a trade-off for each one.

I cared most about it being honest. If you don't ask for a product, it declines. If it can't check something,
it says so. The project has a test set with expected answers, and the misses are published. I built it with
Claude Code as my coding assistant.

The public version is a labelled demo with sample products. I connected Shopify's real catalogue and it works on my
computer, but Shopify requires verified access for a public site, which I don't have."

## Main decisions

| Decision | Why |
| --- | --- |
| AI reads, code ranks | Reading messy language is what AI is good at. Code gives the same order every time, and I can test it and explain it. |
| Word rules as a backup | The free Gemini limit will run out some day. The site should still work, and say which reader was used. |
| Must-haves are filters, wishes are scores | A 1 ton AC isn't a slightly worse 1.5 ton AC. It's the wrong product. Near misses go in their own group. |
| "Best value" beside the top pick | Ranking on what you asked for can favour the dearest option. When it costs over twice the cheapest match, you should see both choices. |
| Say what can't be checked | If you ask for "quiet" and there is no noise data, a silent ranking would look like an answer. |
| One set of contracts | The website and the server check the same Zod schemas, so a mismatch fails loudly. |
| Sample products, clearly labelled | I couldn't use the real source publicly, and invented listings shown as real would mislead people. |
| A daily limit in the server | It keeps the site inside the free quota without billing. |

## What failed

1. **Shopify sign-in.** Production access needs a client ID, and getting one needs photo ID and fingerprint
   checks that I couldn't complete. I tested the sign-in code with a fake server only.
2. **Signed requests.** Shopify describes signing requests as another way to identify yourself. I built it, then
   tested it with a correct signature and a deliberately broken one. In three attempts the catalogue accepted
   both and returned the same results. So a success proved nothing, and I didn't claim it worked.
3. **Word rules as the main reader.** The first version declined only 59.4% of the requests it should have. I
   improved it to 100% on those questions. On new Hindi, Hinglish and misspelt questions it understood only 68.2% of
   products, against 100% for Gemini. I had fitted the rules to the questions I'd seen, so Gemini became the
   main reader.

## Likely questions

**1. Why not let the AI pick the products?**
It could invent a product or a reason, and it might answer differently each time. Here it only fills in a form
about the request, and the server checks that form before using it.

**2. How do you know it works?**
The project has test sets with expected answers. On 20 questions from an outside AI reviewer, not seen while
building and run once, Gemini read all 15 products and 15 budgets and declined all 6 it should. That is a small set.
The older scores are development scores. The ranking has unit tests, and one unseen question showed it still
treats "more than 5 kg" as exactly 5 kg.

**3. What happens when Gemini is down or the limit is reached?**
The word rules read the request instead, and the page shows "Backup word rules". Repeated requests are kept in memory for
10 minutes, and the server makes at most 14 Gemini calls a minute.

**4. How does the ranking work?**
If you name priorities, they are 75% of the score, overall specs are 15% and price is 10%. With no priorities it is
60% specs and 40% price. Each spec is scored between the worst and best option that fits.

**5. How do you stop wrong recommendations?**
The product must match what was asked, the price must fit, and must-haves are strict. If nothing is left, it says so and
shows near misses separately, with what each one misses.

**6. What about privacy and security?**
Only the request text goes to Gemini to be read. The page asks people not to type private details, because Google may use
free-tier text. The key is only on the server. There are no accounts.

**7. What would break with many users?**
The free Gemini limit first. The limits and the cache are also in one server's memory, so with several servers they
would need a shared store such as Redis.

**8. What would you do next?**
Fix limits like "more than 5 kg", then get verified access to a real catalogue. Real listings have messy specs, so
cleaning those would be the main work.
