export function buildRequirementPrompt(query: string): string {
  return [
    "Parse this shopping query for any everyday product in India into the requested JSON fields only.",
    "Do not recommend products, search marketplaces, or add explanations.",
    "Use INR, null for unstated category or budget values, and empty arrays when unknown.",
    "Separate intended uses (activities), priorities (what matters most), and constraints (hard limits).",
    "category is a short lowercase product type such as laptop, smartphone, headphones or mixer grinder; null if no product is named.",
    "productTerms lists the names that product goes by in shop titles, the user's own word first, without brands or adjectives; empty if no product is named. A laptop bag is a bag, not a laptop.",
    "Put brand, size, audience (for men, for women) and feature requirements in constraints.",
    "Return JSON with category, productTerms, budget { min, max, currency }, intendedUses, priorities, constraints.",
    `Query: ${query.trim()}`
  ].join("\n");
}
