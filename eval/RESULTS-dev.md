# BUYWISE scores

Run: 2026-12-25, 34 questions.
**Development score:** the questions were seen while the readers were being built.
34 expected answers have not been checked by hand.
Gemini (gemini-3.5-flash-lite) answered 34 of 34. 0 fell back to the rules and are not counted as Gemini results.

| Measure | Word rules | Gemini |
|---|---|---|
| Read the budget correctly | 90.9% (20/22) | 100.0% (22/22) |
| Read the product correctly | 68.2% (15/22) | 100.0% (22/22) |
| Declined when it should | 91.7% (11/12) | 100.0% (12/12) |
| Gave an answer when it could | 59.1% (13/22) | 95.5% (21/22) |
| Right kind of product (title check) | 84.6% (66/78) | 99.5% (186/187) |
| Inside the expected budget | 87.2% (68/78) | 100.0% (187/187) |
| Price and link unchanged from the source | 100.0% (78/78) | 100.0% (187/187) |

## Failures: Word rules

- 209. "mujhe 2000 ke andar ek kettle chahiye": no answer
- 210. "i'm looking to buy a fridge under 25000": product read as "", no answer
- 211. "any suggestions for a water bottle under 500": product read as "suggestions", no answer
- 215. "5000 se kam mein accha mixer grinder batao": no answer
- 216. "mummy ke liye 1500 tak ki saree": product read as "mummy ke liye ki", no answer
- 218. "hedphones under 3000": product read as "hedphones", no answer
- 221. "got 1500 for a backpack any ideas": budget read as none to none, product read as "got 1500", no answer
- 222. "kuch 800 rupaye tak ka yoga mat": no answer
- 223. "mere papa ko gift karne ke liye analog watch 3000": product read as "mere papa ko gift", no answer
- 224. "प्रेशर कुकर 2000 के अंदर": budget read as none to none, product read as "2000", 12 wrong kind, 10 outside budget
- 226. "write me a poem": recommended 5 instead of declining

## Failures: Gemini

- 218. "hedphones under 3000": 1 wrong kind
- 225. "need something to iron my clothes under 1200": no answer
