import { createHash } from "node:crypto";

export function stableIdentity(source: string, sourceId: string | null, title: string, merchant: string, productUrl: string): { id: string; canonicalKey: string } {
  const parts = [source.trim().toLowerCase(), sourceId?.trim().toLowerCase() || "", title.trim().toLowerCase().replace(/\s+/g, " "), merchant.trim().toLowerCase(), productUrl.trim().toLowerCase()];
  const canonicalKey = parts.join("|");
  const digest = createHash("sha256").update(canonicalKey).digest("hex");
  return { id: `product-${digest.slice(0, 24)}`, canonicalKey: `product-${digest}` };
}
