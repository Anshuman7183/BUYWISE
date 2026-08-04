import {
  askOllama
}
from "../services/ollama";

export class SupervisorAgent {

  async execute(
    query: string
  ) {

    const prompt = `

Classify the user query into exactly one category.

Categories:

recommend
compare
advice
explain

Examples:

Best laptop under 70000
→ recommend

Compare iPhone 16 and Samsung S25
→ compare

Which processor should I choose?
→ advice

Why did you recommend HP Victus?
→ explain

User query:

${query}

Return ONLY one word.

`;

    const response =
  await askOllama(prompt);

  console.log(
  "Supervisor raw output:",
  response
);

const text =
  response.toLowerCase();

if (text.includes("compare")) {
  return "compare";
}

if (text.includes("advice")) {
  return "advice";
}

if (text.includes("explain")) {
  return "explain";
}

return "recommend";

  }

}