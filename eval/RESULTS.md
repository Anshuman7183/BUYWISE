# BUYWISE scores

Run: 2026-12-24, 100 questions, local request parser.
All expected answers were checked by hand by the repo owner.

| Measure | Score |
|---|---|
| Right kind of product (title check) | 99.8% (812/814) |
| Inside the budget | 100.0% (814/814) |
| Price and link unchanged from the source | 100.0% (814/814) |
| Declined when it should | 59.4% (19/32) |
| Gave an answer when it could | 100.0% (68/68) |

## Failures

- 35. "which laptop bag should I buy under 1500": 2 wrong kind
- 60. "suggest a gift": recommended 11 instead of declining
- 61. "I am bored": recommended 3 instead of declining
- 63. "laptop under 500": recommended 2 instead of declining
- 64. "gaming laptop under 3000": recommended 2 instead of declining
- 65. "mixer grinder under 100": recommended 5 instead of declining
- 68. "split air conditioner under 1000": recommended 6 instead of declining
- 70. "new smartphone under 300": recommended 5 instead of declining
- 73. "find me a plumber": recommended 3 instead of declining
- 75. "recharge my mobile": recommended 7 instead of declining
- 78. "help me with my homework": recommended 1 instead of declining
- 82. "tell me a joke": recommended 3 instead of declining
- 84. "hello": recommended 8 instead of declining
- 100. "apply for a loan": recommended 2 instead of declining
