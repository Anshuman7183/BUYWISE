# BUYWISE scores

Run: 2026-12-25, 100 questions.
**Development score:** the questions were seen while the readers were being built.
All expected answers were checked by hand.
Gemini (gemini-3.5-flash-lite) answered 97 of 100. 3 fell back to the rules and are not counted as Gemini results.

| Measure | Word rules | Gemini |
|---|---|---|
| Read the budget correctly | 100.0% (68/68) | 100.0% (66/66) |
| Read the product correctly | 100.0% (68/68) | 100.0% (66/66) |
| Declined when it should | 100.0% (32/32) | 100.0% (31/31) |
| Gave an answer when it could | 100.0% (68/68) | 95.5% (63/66) |
| Right kind of product (title check) | 99.7% (785/787) | 99.5% (659/662) |
| Inside the expected budget | 100.0% (787/787) | 100.0% (662/662) |
| Price and link unchanged from the source | 100.0% (787/787) | 100.0% (662/662) |

## Failures: Word rules

- 35. "which laptop bag should I buy under 1500": 2 wrong kind

## Failures: Gemini

- 20. "which electric kettle should I buy under 1000": no answer
- 35. "which laptop bag should I buy under 1500": 2 wrong kind
- 51. "suggest a good kitchen knife set": no answer
- 52. "suggest a good coffee mug": 1 wrong kind
- 92. "lunch bag under 500": no answer

## Gemini fallbacks

- 7. "beard trimmer under 2000": LLM_REQUEST_FAILED
- 48. "suggest a good stainless steel lunch box": LLM_REQUEST_FAILED
- 66. "running shoes under 50": LLM_REQUEST_FAILED
