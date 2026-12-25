/**
 * Shopify forbids using catalog data for model training, and Google may use
 * free-tier Gemini content to improve its products. So anything containing
 * catalog results is explained by local rules, not sent to an LLM.
 */
export const containsCatalogData = (products: Array<{ source: string }>): boolean => products.some((product) => product.source === "shopify_catalog");
