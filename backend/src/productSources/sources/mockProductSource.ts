import { findSamples } from "../../demo/sampleCatalogue";
import type { ProductSearchRequest, ProductSource, ProductSourceResult } from "../types";

/** The demo: made-up products from one checked file. */
export class MockProductSource implements ProductSource {
  readonly name = "mock";
  async search(request: ProductSearchRequest): Promise<ProductSourceResult> {
    const started = Date.now();
    const products = findSamples(request.requirements.productTerms, request.requirements.category)
      .slice(0, Math.max(0, request.limit ?? 10))
      .map((sample) => {
        // The product contract needs a URL. This one cannot resolve, and the page shows no link for samples.
        const url = `https://sample.invalid/${sample.id}`;
        return { sourceId: sample.id, title: sample.title, merchant: "Sample store", price: sample.price, originalPrice: null, currency: "INR", rating: null, reviewCount: null, merchantUrl: url, productPageUrl: url, imageUrl: null, delivery: null, snippet: sample.summary, specifications: sample.specifications };
      });
    const warnings = products.length ? [] : ["The demo doesn't cover this product yet."];
    return { source: this.name, status: "success", products, warnings, durationMs: Date.now() - started };
  }
}
