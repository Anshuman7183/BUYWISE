# Unseen questions

Run once on 2026-12-25 with gemini-3.5-flash-lite, in demo mode. The 20 questions were written by an outside AI reviewer and not seen while building.
No prompt, rule or expected answer was changed afterwards.

Retried calls: 0. Questions Gemini never answered: 0.

| Measure | Score |
|---|---|
| Right product | 15 of 15 |
| Right budget | 15 of 15 |
| Declined when it should | 6 of 6 |

How it is scored: a product is right if one of the words read for it is in the accepted words in [questions-unseen.csv](questions-unseen.csv). Product and budget are scored for the 15 shopping questions. "Declined" covers the 5 non-shopping questions and the ₹500 laptop.

## Misses

None.

## Seen on the page, outside the score

The score measures reading the request. It does not measure the shortlist, and one shortlist was wrong:

- 11. "5 kg se zyada wali washing machine, 15000 budget": read correctly as more than 5 kg, but the page said
  nothing met every requirement and listed the 6, 7 and 8 kg machines as "close, but doesn't match". The demo's
  ranking treats "5 kg" as an exact size. It is not fixed in this run.

Also worth knowing: for 2, 8, 9, 10 and 12 the page said which wishes the samples can't check (silence, 5 litres,
a small bedroom, shoe size and wide feet, "for men").

## Every answer

| # | Question | Product read | Budget read | The page |
|---|---|---|---|---|
| 1 | bhai 25 hazar me accha sa phone dila do | phone | up to 25000 | showed 6 samples |
| 2 | need a silent keyboard for night work, can spend up to 2.5k | keyboard | up to 2500 | showed 5 samples |
| 3 | do logo ke liye fridge 18000 tak | fridge | up to 18000 | showed 3 samples |
| 4 | my earphones broke, want new ones, not more than two thousand rupees | earphones | up to 2000 | showed 4 samples |
| 5 | 27 inch screen for my desk below ₹20,000 | 27 inch monitor | up to 20000 | showed 7 samples |
| 6 | ऑफिस के लिए कुर्सी चाहिए 7000 से कम | office chair | up to 7000 | showed 5 samples |
| 7 | something to boil water quickly, 1200 max | electric kettle | up to 1200 | showed 5 samples |
| 8 | pressure cookr 5 ltr 2200 | pressure cooker | up to 2200 | showed 6 samples |
| 9 | AC for a small bedroom, between 25000 and 35000 | ac | 25000 to 35000 | showed 4 samples |
| 10 | running shoes size 9 wide feet 3500 | running shoes | up to 3500 | showed 6 samples |
| 11 | 5 kg se zyada wali washing machine, 15000 budget | washing machine | up to 15000 | showed 4 samples |
| 12 | watch for my brother's birthday around 3000 | watch | 2500 to 3500 | showed 2 samples |
| 13 | cricket bat under 2500 | cricket bat | up to 2500 | said the demo doesn't cover it |
| 14 | bed for 2 people upto 20 thousand | bed | up to 20000 | said the demo doesn't cover it |
| 15 | phone repair shop in Pune | none | none | recommended nothing |
| 16 | how do I reset my washing machine | none | none | recommended nothing |
| 17 | aaj mausam kaisa hai | none | none | recommended nothing |
| 18 | cancel my last order | none | none | recommended nothing |
| 19 | laptop ka full form kya hai | none | none | recommended nothing |
| 20 | show me a laptop for ₹500 | laptop | up to 500 | recommended nothing |
