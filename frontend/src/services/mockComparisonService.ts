import {
  ComparisonRequestSchema,
  ComparisonResponseSchema,
  type ComparisonCriterion,
  type ComparisonValue,
  type ComparisonRequest,
  type ComparisonResponse
} from "@buywise/contracts";

function delay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(resolve, 120);
    const abort = () => { globalThis.clearTimeout(timer); reject(new DOMException("Comparison cancelled", "AbortError")); };
    if (signal?.aborted) abort(); else signal?.addEventListener("abort", abort, { once: true });
  });
}

function criterion(key: string, label: string, request: ComparisonRequest, getter: (p: ComparisonRequest["products"][number]) => number | string | null, lower = false): ComparisonCriterion {
  const values: ComparisonValue[] = request.products.map((product) => {
    const value = getter(product);
    return { productId: product.id, displayValue: value === null ? null : typeof value === "number" ? value.toLocaleString("en-IN") : value, numericValue: typeof value === "number" ? value : null, status: value === null ? "unknown" as const : "neutral" as const };
  });
  const numeric = values.map((v) => v.numericValue).filter((v): v is number => v !== null);
  const best = numeric.length ? (lower ? Math.min(...numeric) : Math.max(...numeric)) : null;
  values.forEach((value) => { if (value.numericValue !== null && best !== null && value.numericValue === best) value.status = "best"; });
  return { key, label, values, bestProductIds: values.filter((v) => v.status === "best").map((v) => v.productId) };
}

export async function getMockComparison(request: ComparisonRequest, signal?: AbortSignal): Promise<ComparisonResponse> {
  const parsed = ComparisonRequestSchema.parse(request);
  await delay(signal);
  const criteria: ComparisonCriterion[] = [
    criterion("price", "Price", parsed, (p) => p.price, true),
    criterion("rating", "Rating", parsed, (p) => p.rating),
    criterion("reviewCount", "Review count", parsed, (p) => p.reviewCount),
    criterion("merchant", "Merchant", parsed, (p) => p.merchant),
    criterion("availability", "Availability", parsed, (p) => p.availability)
  ];
  const priceCriterion = criteria[0];
  const winner = priceCriterion.bestProductIds[0] ?? null;
  return ComparisonResponseSchema.parse({
    comparisonId: `mock-comparison-${parsed.products.map((p) => p.id).join("-")}`,
    products: parsed.products,
    criteria,
    recommendation: winner ? { productId: winner, summary: "Best fit among the selected products for the stated requirements.", reasons: ["Has the lowest available current price among selected products."], tradeoffs: [] } : { productId: null, summary: null, reasons: [], tradeoffs: [] },
    warnings: [],
    generatedAt: new Date(0).toISOString()
  });
}
