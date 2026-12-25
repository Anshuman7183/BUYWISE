import { z } from "zod";
import data from "@buywise/contracts/fixtures/sample-products.json";

const Text = z.string().trim().min(1);
const SampleProductSchema = z.object({ id: Text, title: Text, kind: Text.optional(), price: z.number().int().positive(), specifications: z.record(z.string(), Text), summary: Text }).strict();
const CategorySchema = z.object({
  id: Text, label: Text, example: Text,
  /** A product name that ends with one of these belongs here ("gaming laptop"). */
  terms: z.array(Text).min(1),
  /** These match only on their own: "shoe" yes, "formal shoe" no. */
  exact: z.array(Text),
  products: z.array(SampleProductSchema).min(1)
}).strict();
export const SampleCatalogueSchema = z.object({ notice: Text, categories: z.array(CategorySchema).min(1) }).strict();

export const sampleCatalogue = SampleCatalogueSchema.parse(data);
export const demoExamples = sampleCatalogue.categories.map((category) => category.example);

const singular = (value: string): string => value.toLowerCase().trim().replace(/[^a-z0-9. ]+/g, " ").replace(/\s+/g, " ").replace(/([^s])s$/, "$1");
const endsWith = (name: string, term: string): boolean => name === term || name.endsWith(` ${term}`);

/** The made-up products for the product named first in the request; none if the demo doesn't cover it. */
export function findSamples(productTerms: string[] | undefined, category: string | null) {
  // A leading size ("1.5 ton AC") is not part of the product's name.
  const name = singular((productTerms?.[0] ?? category ?? "").replace(/^[\d.]+\s*(ton|inch|litre|liter|kg|l)\b/i, ""));
  if (!name) return [];
  const found = sampleCatalogue.categories.find((entry) => entry.exact.includes(name) || entry.terms.some((term) => endsWith(name, term)));
  if (!found) return [];
  // "earbuds" must not bring up headphones, nor "analog watch" a smartwatch.
  const kind = found.products.map((product) => product.kind).find((value) => value && name.includes(value));
  return kind ? found.products.filter((product) => product.kind === kind) : found.products;
}
