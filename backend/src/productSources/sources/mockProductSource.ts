import type { ProductCandidate, ProductSearchRequest, ProductSource, ProductSourceResult } from "../types";

const samples: Record<string, ProductCandidate[]> = {
  laptop: [
    { sourceId: "mock-laptop-1", title: "SampleBook Pro 14", merchant: "Amazon", price: 64990, originalPrice: 74990, currency: "INR", rating: 4.4, reviewCount: 812, merchantUrl: "https://example.com/amazon", productPageUrl: "https://example.com/products/samplebook-pro-14", imageUrl: null, delivery: "Sample delivery", snippet: "Fictional sample laptop for coding." },
    { sourceId: "mock-laptop-2", title: "StudyMate Air 15", merchant: "Flipkart", price: 52990, originalPrice: null, currency: "INR", rating: 4.1, reviewCount: 421, merchantUrl: "https://example.com/flipkart", productPageUrl: "https://example.com/products/studymate-air-15", imageUrl: null, delivery: null, snippet: "Fictional sample laptop for college." }
  ],
  smartphone: [{ sourceId: "mock-phone-1", title: "SamplePhone X", merchant: "Amazon", price: 29990, originalPrice: 34990, currency: "INR", rating: 4.3, reviewCount: 517, merchantUrl: "https://example.com/amazon", productPageUrl: "https://example.com/products/samplephone-x", imageUrl: null, delivery: null, snippet: "Fictional sample smartphone." }],
  headphones: [{ sourceId: "mock-headphones-1", title: "QuietSound Wireless", merchant: "Flipkart", price: 7990, originalPrice: null, currency: "INR", rating: 4.2, reviewCount: 188, merchantUrl: "https://example.com/flipkart", productPageUrl: "https://example.com/products/quietsound", imageUrl: null, delivery: null, snippet: "Fictional sample headphones." }],
  monitor: [{ sourceId: "mock-monitor-1", title: "ViewSharp 27", merchant: "Amazon", price: 18990, originalPrice: null, currency: "INR", rating: 4, reviewCount: 92, merchantUrl: "https://example.com/amazon", productPageUrl: "https://example.com/products/viewsharp-27", imageUrl: null, delivery: null, snippet: null }],
  keyboard: [{ sourceId: "mock-keyboard-1", title: "TypeWell Mechanical", merchant: "Flipkart", price: 4990, originalPrice: null, currency: "INR", rating: null, reviewCount: null, merchantUrl: "https://example.com/flipkart", productPageUrl: "https://example.com/products/typewell", imageUrl: null, delivery: null, snippet: "Fictional sample keyboard." }]
};

export class MockProductSource implements ProductSource {
  readonly name = "mock";
  async search(request: ProductSearchRequest): Promise<ProductSourceResult> {
    const started = Date.now();
    // An unknown or missing category gets nothing: never another category's products.
    const category = request.requirements.category?.toLowerCase() ?? "";
    const products = (Object.hasOwn(samples, category) ? samples[category]! : []).slice(0, Math.max(0, request.limit ?? 10));
    const warnings = products.length ? [] : ["Demo data has no products for this request."];
    return { source: this.name, status: "success", products, warnings, durationMs: Date.now() - started };
  }
}
