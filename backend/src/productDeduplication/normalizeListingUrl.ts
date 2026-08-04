const tracking = new Set(["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content", "tag", "ref", "ref_", "psc"]);
export function normalizeListingUrl(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value); if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    url.hostname = url.hostname.toLowerCase(); url.hash = "";
    if ((url.protocol === "http:" && url.port === "80") || (url.protocol === "https:" && url.port === "443")) url.port = "";
    [...url.searchParams.keys()].forEach((key) => { if (tracking.has(key.toLowerCase())) url.searchParams.delete(key); });
    url.pathname = url.pathname.replace(/\/+$/, "") || "/";
    return url.toString();
  } catch { return null; }
}
