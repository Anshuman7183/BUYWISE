import { createHash } from "node:crypto";
import { ProductSchema, type Product } from "@buywise/contracts";
import { calculateCompleteness } from "../productNormalization/completeness";
import type { NormalizedProductRecord, ProductProvenance } from "../productNormalization";
import { listingIdentity } from "./listingIdentity";

const fields = ["price", "originalPrice", "rating", "reviewCount", "imageUrl", "availability"] as const;
export function mergeDuplicateRecords(first: NormalizedProductRecord, duplicate: NormalizedProductRecord): { record: NormalizedProductRecord; warnings: string[] } {
  const product: Product = { ...first.product }; const warnings: string[] = [];
  for (const field of fields) {
    const current = product[field]; const incoming = duplicate.product[field];
    if (current === null && incoming !== null) (product as unknown as Record<string, unknown>)[field] = incoming;
    else if (current !== null && incoming !== null && current !== incoming) warnings.push(`Conflicting ${field} values were retained from the first listing.`);
  }
  const provenance = [...first.provenance, ...duplicate.provenance].filter((item, index, all) => all.findIndex((candidate) => provenanceKey(candidate) === provenanceKey(item)) === index);
  const identity = listingIdentity({ product, provenance }); const digest = createHash("sha256").update(identity).digest("hex");
  product.id = `product-${digest.slice(0, 24)}`; product.canonicalKey = `product-${digest}`; product.dataCompleteness = calculateCompleteness(product);
  const parsed = ProductSchema.safeParse(product);
  if (!parsed.success) return { record: first, warnings: ["A merged product failed canonical validation and the first record was retained."] };
  return { record: { product: parsed.data, provenance }, warnings };
}
function provenanceKey(item: ProductProvenance): string { return [item.source, item.sourceId, item.merchant, item.merchantUrl, item.productPageUrl].map((value) => value ?? "").join("|").toLowerCase(); }
