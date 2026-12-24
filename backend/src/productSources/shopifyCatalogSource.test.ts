import { describe, expect, it, vi } from "vitest";
import { ShopifyCatalogSource, SHOPIFY_CACHE_MS, type ShopifyTransport } from "./sources/shopifyCatalogSource";
import success from "./fixtures/shopify-success.json";

const request = { query: "mixer grinder under 3000", requirements: { category: null, productTerms: ["mixer grinder"], budget: { min: null, max: 3000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] } };
const config = { profileUrl: "https://example.com/agent.json" };
const transport = (response: Partial<{ status: number; data: unknown; retryAfter: string }> = {}) => ({ post: vi.fn(async () => ({ status: 200, data: success, ...response })) }) satisfies ShopifyTransport;

describe("ShopifyCatalogSource", () => {
  it("asks for India in rupees, with the budget plus 10% in paise", async () => {
    const fake = transport();
    await new ShopifyCatalogSource(config, fake).search(request);
    const args = (fake.post.mock.calls[0] as unknown as [{ params: { arguments: any } }])[0].params.arguments;
    expect(args.meta["ucp-agent"].profile).toBe(config.profileUrl);
    expect(args.catalog).toMatchObject({ query: "mixer grinder", context: { address_country: "IN", currency: "INR" }, filters: { ships_to: { country: "IN" } } });
    expect(args.catalog.filters.price).toEqual({ max: 330000 });
  });
  it("reads a second page with the cursor unchanged", async () => {
    const fake = transport({ data: { result: { structuredContent: { products: [], pagination: { has_next_page: true, cursor: "abc==" } } } } });
    await new ShopifyCatalogSource(config, fake).search(request);
    expect(fake.post).toHaveBeenCalledTimes(2);
    expect((fake.post.mock.calls[1] as unknown as [any])[0].params.arguments.catalog.pagination).toEqual({ limit: 10, cursor: "abc==" });
  });
  it("keeps budget wording out of the search text", async () => {
    const fake = transport();
    await new ShopifyCatalogSource(config, fake).search({ ...request, requirements: { ...request.requirements, constraints: ["under 3000", "budget around 800", "750 watt"] } });
    expect((fake.post.mock.calls[0] as unknown as [any])[0].params.arguments.catalog.query).toBe("mixer grinder 750 watt");
  });
  it("converts paise, keeps the link exactly and skips offers it cannot show", async () => {
    const result = await new ShopifyCatalogSource(config, transport()).search(request);
    expect(result.products).toHaveLength(1);
    expect(result.products[0]).toMatchObject({ title: "Test Mixer Grinder", merchant: "Test Seller", price: 1599, originalPrice: 1999, currency: "INR", rating: 4, reviewCount: 12, productPageUrl: "https://seller.example/products/mixer?variant=2&_gsid=abc&utm_source=shopify" });
  });
  it("reuses a result for under 10 minutes, keeping the original check time", async () => {
    const fake = transport(); let time = 1_000_000;
    const source = new ShopifyCatalogSource(config, fake, () => time);
    const first = await source.search(request);
    time += SHOPIFY_CACHE_MS - 1;
    expect((await source.search(request)).products[0]?.checkedAt).toBe(first.products[0]?.checkedAt);
    expect(fake.post).toHaveBeenCalledTimes(1);
    time += 1;
    await source.search(request);
    expect(fake.post).toHaveBeenCalledTimes(2);
  });
  it("stops calling after a rate limit until Retry-After passes", async () => {
    const fake = transport({ status: 429, retryAfter: "20", data: {} }); let time = 0;
    const source = new ShopifyCatalogSource(config, fake, () => time);
    expect((await source.search(request)).warnings[0]).toMatch(/limit.*20 seconds/);
    time = 5000;
    expect((await source.search(request)).warnings[0]).toMatch(/15 seconds/);
    expect(fake.post).toHaveBeenCalledTimes(1);
  });
  it("says so when the catalog is empty, broken or unreachable, without making anything up", async () => {
    const empty = await new ShopifyCatalogSource(config, transport({ data: { result: { structuredContent: { products: [] } } } })).search(request);
    expect(empty).toMatchObject({ products: [], warnings: [expect.stringMatching(/no products/)] });
    const broken = await new ShopifyCatalogSource(config, transport({ data: { error: { message: "x" } } })).search(request);
    expect(broken).toMatchObject({ status: "failed", products: [] });
    const down = await new ShopifyCatalogSource(config, { post: async () => { throw new Error("timeout"); } }).search(request);
    expect(down).toMatchObject({ status: "failed", products: [], warnings: [expect.stringMatching(/unreachable/)] });
  });
  it("does not call without a profile link", async () => {
    const fake = transport();
    expect((await new ShopifyCatalogSource({}, fake).search(request)).status).toBe("failed");
    expect(fake.post).not.toHaveBeenCalled();
  });
});

describe("ShopifyCatalogSource sign-in", () => {
  const signedIn = { profileUrl: "https://example.com/agent.json", clientId: "test-id", clientSecret: "test-secret" };
  const request = { query: "toaster under 2000", requirements: { category: null, productTerms: ["toaster"], budget: { min: null, max: 2000, currency: "INR" as const }, intendedUses: [], priorities: [], constraints: [] } };
  const fake = (token: { status: number; data: unknown }) => ({ post: vi.fn(async (_body: Record<string, unknown>, _options: { token?: string | undefined }) => ({ status: 200, data: success as unknown })), signIn: vi.fn(async () => token) });

  it("sends the access token and reuses it", async () => {
    const transport = fake({ status: 200, data: { access_token: "abc" } });
    const source = new ShopifyCatalogSource(signedIn, transport);
    await source.search(request);
    await source.search({ ...request, query: "other", requirements: { ...request.requirements, productTerms: ["kettle"] } });
    expect(transport.signIn).toHaveBeenCalledTimes(1);
    expect(transport.post.mock.calls[0]![1].token).toBe("abc");
  });
  it("fails clearly, without searching, when sign-in is rejected", async () => {
    const transport = fake({ status: 401, data: {} });
    const result = await new ShopifyCatalogSource(signedIn, transport).search(request);
    expect(result).toMatchObject({ status: "failed", products: [] });
    expect(result.warnings[0]).toContain("sign-in");
    expect(result.warnings.join()).not.toContain("test-secret");
    expect(transport.post).not.toHaveBeenCalled();
  });
  it("requires a client ID and secret when told to", async () => {
    const transport = fake({ status: 200, data: {} });
    const result = await new ShopifyCatalogSource({ profileUrl: signedIn.profileUrl, requireSignIn: true }, transport).search(request);
    expect(result.status).toBe("failed");
    expect(transport.post).not.toHaveBeenCalled();
  });
});
