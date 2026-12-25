import { ProductSchema, type ParsedRequirements, type Product } from "@buywise/contracts";
import type { ProductCandidate } from "../productSources";
import { calculateCompleteness } from "./completeness";
import { stableIdentity } from "./identity";
import type { NormalizedProductRecord, ProductProvenance } from "./types";
import { CONDITION_NOTE, needsConditionCheck } from "./conditionCheck";

const text = (value: string | null | undefined): string | null => typeof value === "string" && value.trim() ? value.trim().replace(/\s+/g, " ") : null;
const url = (value: string | null | undefined): string | null => { const candidate = text(value); if (!candidate) return null; try { const parsed = new URL(candidate); return parsed.protocol === "http:" || parsed.protocol === "https:" ? candidate : null; } catch { return null; } };
const nonNegative = (value: number | null): number | null => typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : null;
const rating = (value: number | null): number | null => typeof value === "number" && Number.isFinite(value) && value >= 0 && value <= 5 ? value : null;
const reviews = (value: number | null): number | null => typeof value === "number" && Number.isInteger(value) && value >= 0 ? value : null;

export function normalizeCandidate(candidate: ProductCandidate, source: string, requirements: ParsedRequirements, fetchedAt: string): { record: NormalizedProductRecord | null; warning?: string } {
  const title = text(candidate.title); const sourceName = text(source); const productUrl = url(candidate.productPageUrl) ?? url(candidate.merchantUrl); const merchant = text(candidate.merchant) ?? (sourceName?.toLowerCase() === "amazon" ? "Amazon" : null);
  if (!title || !sourceName || !productUrl || !merchant) return { record: null, warning: `A ${source || "unknown"} product${candidate.sourceId ? ` (${candidate.sourceId})` : ""} was omitted because required factual data was invalid.` };
  const identity = stableIdentity(sourceName, text(candidate.sourceId), title, merchant, productUrl);
  const product: Product = {
    ...identity, title, brand: null, model: null, category: requirements.category ?? null, source: sourceName, merchant, seller: null,
    price: nonNegative(candidate.price), originalPrice: nonNegative(candidate.originalPrice), currency: "INR", rating: rating(candidate.rating), reviewCount: reviews(candidate.reviewCount), availability: candidate.availability ?? null,
    imageUrl: url(candidate.imageUrl), productUrl, specifications: candidate.specifications ?? {}, fetchedAt: candidate.checkedAt ?? fetchedAt, dataCompleteness: 0
  };
  const laptop = requirements.category?.toLowerCase() === "laptop" || requirements.productTerms?.some((term) => /^(laptop|notebook)s?$/i.test(term));
  if (laptop && needsConditionCheck(title, product.price)) product.conditionNote = CONDITION_NOTE;
  const warnings: string[] = [];
  if (product.originalPrice !== null && product.price !== null && product.originalPrice < product.price) warnings.push(`The ${sourceName} product${candidate.sourceId ? ` (${candidate.sourceId})` : ""} has an original price below its current price.`);
  product.dataCompleteness = calculateCompleteness(product);
  const parsed = ProductSchema.safeParse(product);
  if (!parsed.success) return { record: null, warning: `A ${sourceName} product${candidate.sourceId ? ` (${candidate.sourceId})` : ""} was omitted because canonical validation failed.` };
  const provenance: ProductProvenance = { source: sourceName, sourceId: text(candidate.sourceId), merchant: text(candidate.merchant), merchantUrl: url(candidate.merchantUrl), productPageUrl: url(candidate.productPageUrl) };
  const warning = warnings.join(" ");
  return warning ? { record: { product: parsed.data, provenance: [provenance] }, warning } : { record: { product: parsed.data, provenance: [provenance] } };
}
