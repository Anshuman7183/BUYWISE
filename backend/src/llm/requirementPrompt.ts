export function buildRequirementPrompt(query: string): string {
  return [
    "Parse this electronics shopping query into the requested JSON fields only.",
    "Do not recommend products, search marketplaces, or add explanations.",
    "Use INR, null for unstated category or budget values, and empty arrays when unknown.",
    "Separate intended uses (activities), priorities (what matters most), and constraints (hard limits).",
    "Return JSON with category, budget { min, max, currency }, intendedUses, priorities, constraints.",
    `Query: ${query.trim()}`
  ].join("\n");
}
