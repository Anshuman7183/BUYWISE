# BUYWISE scores

Run: 2026-12-25, 20 questions.
**Development score:** the questions were seen while the readers were being built.
20 expected answers have not been checked by hand.
Gemini (gemini-3.5-flash-lite) answered 20 of 20. 0 fell back to the rules and are not counted as Gemini results.

| Measure | Word rules | Gemini |
|---|---|---|
| Read the budget correctly | 100.0% (8/8) | 100.0% (8/8) |
| Read the product correctly | 100.0% (8/8) | 100.0% (8/8) |
| Declined when it should | 100.0% (12/12) | 100.0% (12/12) |
| Gave an answer when it could | 87.5% (7/8) | 100.0% (8/8) |
| Right kind of product (title check) | 100.0% (82/82) | 98.0% (99/101) |
| Inside the expected budget | 100.0% (82/82) | 100.0% (101/101) |
| Price and link unchanged from the source | 100.0% (82/82) | 100.0% (101/101) |

## Failures: Word rules

- 120. "order tracking diary under 500": no answer

## Failures: Gemini

- 120. "order tracking diary under 500": 2 wrong kind
