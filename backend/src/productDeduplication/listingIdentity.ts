import type { NormalizedProductRecord } from "../productNormalization";
import { normalizeListingUrl } from "./normalizeListingUrl";

export const normalizeMerchant = (value: string | null | undefined): string | null => {
  if (!value) return null; const normalized = value.toLowerCase().trim().replace(/^www\./, "").replace(/\.com$|\.in$/g, "");
  return normalized === "amazon" || normalized === "amazonindia" ? "amazon" : normalized === "flipkart" ? "flipkart" : normalized || null;
};
const sourceIds = (record: NormalizedProductRecord) => record.provenance.map((item) => ({ source: item.source.toLowerCase(), merchant: normalizeMerchant(item.merchant ?? record.product.merchant), id: item.sourceId?.trim() || null })).filter((item) => item.id);
const urls = (record: NormalizedProductRecord) => record.provenance.map((item) => normalizeListingUrl(item.productPageUrl) ?? normalizeListingUrl(item.merchantUrl)).filter((item): item is string => Boolean(item));
export function sameListing(a: NormalizedProductRecord, b: NormalizedProductRecord): boolean {
  const aIds = sourceIds(a); const bIds = sourceIds(b);
  for (const left of aIds) for (const right of bIds) {
    if (left.source === right.source && left.merchant && right.merchant && left.merchant === right.merchant && left.id !== right.id) return false;
    if (left.merchant && left.merchant === right.merchant && left.id === right.id) return true;
  }
  const aUrls = urls(a); const bUrls = urls(b);
  if (aUrls.some((url) => bUrls.includes(url))) {
    const merchants = [normalizeMerchant(a.product.merchant), normalizeMerchant(b.product.merchant)];
    return merchants[0] !== null && merchants[0] === merchants[1];
  }
  const merchantEqual = normalizeMerchant(a.product.merchant) === normalizeMerchant(b.product.merchant);
  const titleEqual = a.product.title.trim().toLowerCase().replace(/\s+/g, " ") === b.product.title.trim().toLowerCase().replace(/\s+/g, " ");
  const compatibleUrl = aUrls.length > 0 && bUrls.length > 0 && aUrls.some((left) => bUrls.some((right) => new URL(left).hostname === new URL(right).hostname));
  return merchantEqual && titleEqual && compatibleUrl && aIds.length === 0 && bIds.length === 0;
}
export function listingIdentity(record: NormalizedProductRecord): string {
  const ids = sourceIds(record).map((item) => `${item.merchant}:${item.id}`).sort();
  const urls = urlsFor(record).sort();
  return ids[0] ?? urls[0] ?? `${normalizeMerchant(record.product.merchant) ?? ""}:${record.product.title.trim().toLowerCase().replace(/\s+/g, " ")}`;
}
function urlsFor(record: NormalizedProductRecord): string[] { return urls(record); }
