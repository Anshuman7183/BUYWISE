import fixture from "@buywise/contracts/fixtures/recommendation-success.json";
import {
  RecommendationRequestSchema,
  RecommendationResponseSchema,
  type RecommendationResponse
} from "@buywise/contracts";

const MOCK_DELAY_MS = 650;

function waitForMockDelay(signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const timer = globalThis.setTimeout(resolve, MOCK_DELAY_MS);
    const cancel = () => {
      globalThis.clearTimeout(timer);
      reject(new DOMException("Mock recommendation request cancelled", "AbortError"));
    };

    if (signal?.aborted) {
      cancel();
      return;
    }

    signal?.addEventListener("abort", cancel, { once: true });
  });
}

export async function getMockRecommendation(
  query: string,
  signal?: AbortSignal
): Promise<RecommendationResponse> {
  const parsedRequest = RecommendationRequestSchema.parse({ query });
  await waitForMockDelay(signal);

  const text = parsedRequest.query.toLowerCase();
  // Demo data only has laptops: anything else gets nothing, not a laptop.
  const isLaptop = /\b(laptop|notebook)s?\b(?!\s+(bag|sleeve|stand|case|cover|charger|table|cooler|backpack))/.test(text);
  const amount = /(?:under|below|upto|up to|within)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)(k)?/.exec(text);
  const max = amount ? Number(amount[1]!.replace(/,/g, "")) * (amount[2] ? 1000 : 1) : null;

  const lowest = /(?:above|over|at least|more than|minimum)\s*(?:₹|rs\.?|inr)?\s*([\d,]+(?:\.\d+)?)(k)?\b(?!\s*(?:gb|tb|hz|inch|hour))/.exec(text);
  const min = lowest ? Number(lowest[1]!.replace(/,/g, "")) * (lowest[2] ? 1000 : 1) : null;

  const base = RecommendationResponseSchema.parse(fixture);
  const all = isLaptop ? base.products.map((product) => ({ ...product, source: "mock" })) : [];
  const demo = all.filter((product) => min === null || (product.price !== null && product.price >= min));
  const below = all.length - demo.length;
  const products = demo.filter((product) => max === null || (product.price !== null && product.price <= max));
  const shown = new Set(products.map((product) => product.id));
  const explained = base.explanation?.products.filter((item) => shown.has(item.productId)) ?? [];

  return RecommendationResponseSchema.parse({
    ...base,
    query: parsedRequest.query,
    requestId: `mock-${base.requestId}`,
    requirements: { ...base.requirements, budget: { ...base.requirements.budget, min, max: max ?? base.requirements.budget.max } },
    products,
    slightlyOverBudget: demo.filter((product) => max !== null && product.price !== null && product.price > max && product.price <= max * 1.1),
    explanation: products.length && base.explanation ? { ...base.explanation, products: explained } : null,
    warnings: isLaptop ? [...base.warnings, ...(below ? [`${below} ${below === 1 ? "result" : "results"} below your minimum of ₹${min!.toLocaleString("en-IN")} were left out.`] : [])] : ["Demo data only covers laptops, so there is nothing to show for this request."],
    sources: [{ name: "mock", status: "success", productCount: demo.length, message: null }]
  });
}
