import type { ComparisonCriterion, ComparisonValue, Product } from "@buywise/contracts";

const money = (value: number | null) => value === null ? null : `₹${value.toLocaleString("en-IN")}`;
const numericCriterion = (key: string, label: string, products: Product[], getter: (product: Product) => number | null, lowerIsBetter = false, markBest = true): ComparisonCriterion => {
  const numbers = products.map(getter).filter((value): value is number => value !== null && Number.isFinite(value));
  const best = numbers.length ? (lowerIsBetter ? Math.min(...numbers) : Math.max(...numbers)) : null;
  const values: ComparisonValue[] = products.map((product) => { const numericValue = getter(product); return { productId: product.id, displayValue: numericValue === null ? null : key === "price" || key === "originalPrice" ? money(numericValue) : key === "dataCompleteness" ? `${Math.round(numericValue * 100)}%` : numericValue.toLocaleString("en-IN"), numericValue, status: numericValue === null ? "unknown" : markBest && best !== null && numericValue === best ? "best" : "neutral" }; });
  return { key, label, values, bestProductIds: values.filter((value) => value.status === "best").map((value) => value.productId) };
};

const displayCriterion = (key: string, label: string, products: Product[], getter: (product: Product) => string | null): ComparisonCriterion => ({ key, label, values: products.map((product) => { const displayValue = getter(product); return { productId: product.id, displayValue, numericValue: null, status: displayValue === null ? "unknown" : "neutral" }; }), bestProductIds: [] });

export function buildComparisonCriteria(products: Product[]): ComparisonCriterion[] {
  const criteria: ComparisonCriterion[] = [numericCriterion("price", "Price", products, (product) => product.price, true), numericCriterion("originalPrice", "Original price", products, (product) => product.originalPrice, true, false), numericCriterion("rating", "Rating", products, (product) => product.rating), numericCriterion("reviewCount", "Review count", products, (product) => product.reviewCount), displayCriterion("merchant", "Merchant", products, (product) => product.merchant), displayCriterion("availability", "Availability", products, (product) => product.availability), numericCriterion("dataCompleteness", "Data completeness", products, (product) => product.dataCompleteness)];
  const specificationKeys = new Map<string, string>();
  products.forEach((product) => Object.keys(product.specifications).forEach((key) => { const normalized = key.trim().toLowerCase(); if (normalized && !specificationKeys.has(normalized)) specificationKeys.set(normalized, key); }));
  [...specificationKeys.keys()].sort().slice(0, 10).forEach((normalized) => {
    const label = specificationKeys.get(normalized) ?? normalized;
    const values = products.map((product) => { const entry = Object.entries(product.specifications).find(([key]) => key.trim().toLowerCase() === normalized); const displayValue = entry?.[1]?.trim() || null; const status: "unknown" | "neutral" = displayValue === null ? "unknown" : "neutral"; return { productId: product.id, displayValue, numericValue: null, status }; });
    if (values.some((value) => value.displayValue !== null)) criteria.push({ key: `specification:${normalized}`, label, values, bestProductIds: [] });
  });
  return criteria;
}
