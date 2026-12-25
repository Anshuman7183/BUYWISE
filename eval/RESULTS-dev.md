# BUYWISE scores

Run: 2026-12-25, 34 questions.
**Development score:** the questions were seen while the readers were being built.
34 expected answers have not been checked by hand.
Gemini (gemini-3.5-flash-lite) answered 33 of 34. 1 fell back to the rules and are not counted as Gemini results.

| Measure | Word rules | Gemini |
|---|---|---|
| Read the budget correctly | 90.9% (20/22) | 100.0% (21/21) |
| Read the product correctly | 68.2% (15/22) | 100.0% (21/21) |
| Declined when it should | 83.3% (10/12) | 100.0% (12/12) |
| Gave an answer when it could | 54.5% (12/22) | 95.2% (20/21) |
| Right kind of product (title check) | 84.1% (58/69) | 99.4% (157/158) |
| Inside the expected budget | 87.0% (60/69) | 100.0% (158/158) |
| Price and link unchanged from the source | 100.0% (69/69) | 100.0% (158/158) |

## Failures: Word rules

- 209. "mujhe 2000 ke andar ek kettle chahiye": no answer
- 210. "i'm looking to buy a fridge under 25000": product read as "", no answer
- 211. "any suggestions for a water bottle under 500": product read as "suggestions", no answer
- 214. "my laptop is broken what do i do": recommended 2 instead of declining
- 215. "5000 se kam mein accha mixer grinder batao": no answer
- 216. "mummy ke liye 1500 tak ki saree": product read as "mummy ke liye ki", no answer
- 218. "hedphones under 3000": product read as "hedphones", no answer
- 221. "got 1500 for a backpack any ideas": budget read as none to none, product read as "got 1500", no answer
- 222. "kuch 800 rupaye tak ka yoga mat": no answer
- 223. "mere papa ko gift karne ke liye analog watch 3000": product read as "mere papa ko gift", no answer
- 224. "प्रेशर कुकर 2000 के अंदर": budget read as none to none, product read as "2000", 11 wrong kind, 9 outside budget
- 225. "need something to iron my clothes under 1200": no answer
- 226. "write me a poem": recommended 6 instead of declining

## Failures: Gemini

- 215. "5000 se kam mein accha mixer grinder batao": no answer
- 218. "hedphones under 3000": 1 wrong kind

## Gemini fallbacks

- 211. "any suggestions for a water bottle under 500": LLM_REQUEST_FAILED
