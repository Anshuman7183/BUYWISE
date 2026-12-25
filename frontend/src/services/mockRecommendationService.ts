import catalogue from "@buywise/contracts/fixtures/sample-products.json";
import {
  RecommendationRequestSchema,
  RecommendationResponseSchema,
  type Product,
  type RecommendationResponse
} from "@buywise/contracts";

const amountAfter = (words: string, text: string): number | null => {
  const found = new RegExp(`(?:${words})\\s*(?:₹|rs\\.?|inr)?\\s*([\\d,]+(?:\\.\\d+)?)(k)?\\b(?!\\s*(?:gb|tb|hz|inch|hour))`).exec(text);
  return found ? Number(found[1]!.replace(/,/g, "")) * (found[2] ? 1000 : 1) : null;
};

/**
 * Runs the page without a server. It uses the server's sample catalogue, but only matches the
 * product name and budget: the real reading and ranking are on the server and are not copied here.
 */
export async function getMockRecommendation(query: string, signal?: AbortSignal): Promise<RecommendationResponse> {
  const request = RecommendationRequestSchema.parse({ query });
  signal?.throwIfAborted();
  const text = request.query.toLowerCase();
  // The product is usually the last one named: "laptop backpack" is a backpack.
  const named = catalogue.categories
    .flatMap((category) => [...category.terms, ...category.exact].map((term) => ({ category, term, at: text.search(new RegExp(`\\b${term}s?\\b(?!\\s+(sleeve|stand|case|cover|charger|table|cooler))`)) })))
    .filter(({ at }) => at >= 0)
    .sort((a, b) => b.at + b.term.length - (a.at + a.term.length) || b.term.length - a.term.length)[0];
  const max = amountAfter("under|below|upto|up to|within", text);
  const min = amountAfter("above|over|at least|more than|minimum", text);
  const now = new Date().toISOString();

  const all: Product[] = (named?.category.products ?? []).map((product) => ({
    id: product.id, canonicalKey: product.id, title: product.title, brand: null, model: null, category: named!.category.id, source: "mock", merchant: "Sample store", seller: null,
    price: product.price, originalPrice: null, currency: "INR", rating: null, reviewCount: null, availability: null, imageUrl: null, productUrl: `https://sample.invalid/${product.id}`,
    specifications: Object.fromEntries(Object.entries(product.specifications).filter((entry): entry is [string, string] => typeof entry[1] === "string")), fetchedAt: now, dataCompleteness: 0.5
  }));
  const aboveMinimum = all.filter((product) => min === null || product.price! >= min);

  return RecommendationResponseSchema.parse({
    requestId: `offline-${now}-${request.query.length}`,
    query: request.query,
    requirements: { category: named?.category.id ?? null, productTerms: named ? [named.term] : [], budget: { min, max, currency: "INR" }, intendedUses: [], priorities: [], constraints: [] },
    products: aboveMinimum.filter((product) => max === null || product.price! <= max).sort((a, b) => a.price! - b.price!),
    slightlyOverBudget: aboveMinimum.filter((product) => max !== null && product.price! > max && product.price! <= max * 1.1),
    ...(named ? {} : { demoExamples: catalogue.categories.map((category) => category.example) }),
    reader: "rules",
    summary: null,
    explanation: null,
    warnings: named ? ["Running without the server: matched by name and budget only, cheapest first."] : [],
    sources: [{ name: "mock", status: "success", productCount: all.length, message: null }],
    generatedAt: now
  });
}
