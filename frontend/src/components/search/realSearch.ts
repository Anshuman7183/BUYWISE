import type { RecommendationResponse } from "@buywise/contracts";
import { readRequest, shareWord } from "./readRequest";

/** Each site's ordinary search page, in alphabetical order. */
const SITES: Array<{ name: string; page: string; parameters: Record<string, string>; search: string }> = [
  { name: "Amazon.in", page: "https://www.amazon.in/s", parameters: {}, search: "k" },
  { name: "Flipkart", page: "https://www.flipkart.com/search", parameters: {}, search: "q" },
  { name: "Google Shopping", page: "https://www.google.com/search", parameters: { tbm: "shop" }, search: "q" }
];

/** Only what was read from the request: product, must-haves, maximum budget. Never a sample's name. */
export function realSearchText(response: RecommendationResponse): string | null {
  const { product, mustHaves } = readRequest(response.query, response.requirements);
  if (!product) return null;
  const { max } = response.requirements.budget;
  // "split type" adds nothing to "split AC". Anything with a number is kept.
  const extra = mustHaves.filter((value) => /\d/.test(value) || !shareWord(value, product));
  return [product, ...extra, ...(max === null ? [] : [`under ${max}`])].join(" ");
}

export const realSearchLinks = (text: string) => SITES.map(({ name, page, parameters, search }) => ({ name, href: `${page}?${new URLSearchParams({ ...parameters, [search]: text })}` }));
