# BUYWISE scores

Run: 2026-12-25, 100 questions.
**Development score:** the questions were seen while the readers were being built.
All expected answers were checked by hand.
Gemini (gemini-3.5-flash-lite) answered 100 of 100. 0 fell back to the rules and are not counted as Gemini results.

| Measure | Word rules | Gemini |
|---|---|---|
| Read the budget correctly | 100.0% (68/68) | 100.0% (68/68) |
| Read the product correctly | 100.0% (68/68) | 100.0% (68/68) |
| Declined when it should | 100.0% (32/32) | 93.8% (30/32) |
| Gave an answer when it could | 100.0% (68/68) | 95.6% (65/68) |
| Right kind of product (title check) | 99.8% (803/805) | 99.9% (778/779) |
| Inside the expected budget | 100.0% (805/805) | 100.0% (779/779) |
| Price and link unchanged from the source | 100.0% (805/805) | 100.0% (779/779) |

## Failures: Word rules

- 35. "which laptop bag should I buy under 1500": 2 wrong kind

## Failures: Gemini

- 19. "running shoes under 4000": 1 wrong kind
- 34. "school bag under 1000": no answer
- 35. "which laptop bag should I buy under 1500": no answer
- 69. "gold ring under 100": recommended 2 instead of declining
- 87. "iron box under 1000": no answer
- 99. "diamond necklace under 50": recommended 8 instead of declining
