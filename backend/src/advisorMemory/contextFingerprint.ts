import { createHash } from "node:crypto";
import type { ParsedRequirements, Product } from "@buywise/contracts";

function normalize(value: string): string {
  return value.trim().replace(/\s+/g, " ").toLowerCase();
}

export function buildAdvisorContextFingerprint(input: { originalQuery: string; requirements: ParsedRequirements; products: Array<Pick<Product, "id" | "canonicalKey">> }): string {
  const identity = {
    query: normalize(input.originalQuery),
    requirements: {
      category: input.requirements.category ? normalize(input.requirements.category) : null,
      budget: input.requirements.budget,
      intendedUses: input.requirements.intendedUses.map(normalize).sort(),
      priorities: input.requirements.priorities.map(normalize).sort(),
      constraints: input.requirements.constraints.map(normalize).sort()
    },
    products: input.products.map((product) => ({ id: product.id, canonicalKey: product.canonicalKey }))
  };
  return createHash("sha256").update(JSON.stringify(identity)).digest("hex");
}
