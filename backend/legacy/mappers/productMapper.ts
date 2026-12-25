import { ProductSchema, type Product } from "@buywise/contracts";

type LegacyProduct = Record<string, unknown>;

export interface ProductMappingResult {
  products: Product[];
  warnings: string[];
}

function asRecord(value: unknown): LegacyProduct | null {
  return typeof value === "object" && value !== null
    ? value as LegacyProduct
    : null;
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function nonNegativeNumber(value: unknown): number | null {
  const candidate = typeof value === "number"
    ? value
    : typeof value === "string"
      ? Number(value.replace(/[₹,\s]/g, ""))
      : Number.NaN;

  return Number.isFinite(candidate) && candidate >= 0 ? candidate : null;
}

function validHttpUrl(value: unknown): string | null {
  const candidate = nonEmptyString(value);
  if (!candidate) return null;

  try {
    const parsed = new URL(candidate);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

function slug(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function specifications(value: unknown): Record<string, string> {
  const record = asRecord(value);
  if (!record) return {};

  return Object.fromEntries(
    Object.entries(record)
      .map(([key, item]) => [key.trim(), nonEmptyString(item)] as const)
      .filter((entry): entry is readonly [string, string] =>
        entry[0].length > 0 && entry[1] !== null
      )
  );
}

function completeness(product: {
  price: number | null;
  originalPrice: number | null;
  seller: string | null;
  rating: number | null;
  reviewCount: number | null;
  availability: string | null;
  imageUrl: string | null;
  brand: string | null;
  model: string | null;
  specifications: Record<string, string>;
}): number {
  const present = [
    product.price,
    product.originalPrice,
    product.seller,
    product.rating,
    product.reviewCount,
    product.availability,
    product.imageUrl,
    product.brand,
    product.model,
    Object.keys(product.specifications).length > 0 ? true : null
  ].filter((value) => value !== null).length;

  return Number((present / 10).toFixed(2));
}

export function mapLegacyProducts(
  values: unknown[],
  fetchedAt = new Date().toISOString()
): ProductMappingResult {
  const products: Product[] = [];
  const warnings: string[] = [];

  values.forEach((value) => {
    const raw = asRecord(value);
    const rawId = raw ? nonEmptyString(raw.id) ?? (
      typeof raw.id === "number" && Number.isFinite(raw.id)
        ? String(raw.id)
        : null
    ) : null;
    const title = raw ? nonEmptyString(raw.name ?? raw.title) : null;
    const source = raw ? nonEmptyString(raw.source) : null;
    const productUrl = raw ? validHttpUrl(raw.buyUrl ?? raw.productUrl) : null;

    if (!raw || !rawId || !title || !source || !productUrl) {
      warnings.push("A legacy product was omitted because its ID, title, source, or product URL was invalid.");
      return;
    }

    const merchant = nonEmptyString(raw.merchant) ?? source;
    const id = `${slug(source)}-${rawId}`;
    const canonicalKey = [source, rawId, title, productUrl]
      .map(slug)
      .join("|");
    const brand = nonEmptyString(raw.brand);
    const model = nonEmptyString(raw.model);
    const category = nonEmptyString(raw.category);
    const seller = nonEmptyString(raw.seller);
    const price = nonNegativeNumber(raw.price);
    const originalPrice = nonNegativeNumber(raw.originalPrice);
    const ratingCandidate = nonNegativeNumber(raw.rating);
    const rating = ratingCandidate !== null && ratingCandidate <= 5
      ? ratingCandidate
      : null;
    const reviewCountCandidate = nonNegativeNumber(raw.reviewCount);
    const reviewCount = reviewCountCandidate !== null && Number.isInteger(reviewCountCandidate)
      ? reviewCountCandidate
      : null;
    const availability = nonEmptyString(raw.availability);
    const imageUrl = validHttpUrl(raw.imageUrl ?? raw.image);
    const mappedSpecifications = specifications(raw.specifications);

    const candidate: Product = {
      id,
      canonicalKey,
      title,
      brand,
      model,
      category,
      source,
      merchant,
      seller,
      price,
      originalPrice,
      currency: "INR",
      rating,
      reviewCount,
      availability,
      imageUrl,
      productUrl,
      specifications: mappedSpecifications,
      fetchedAt,
      dataCompleteness: completeness({
        price,
        originalPrice,
        seller,
        rating,
        reviewCount,
        availability,
        imageUrl,
        brand,
        model,
        specifications: mappedSpecifications
      })
    };

    const parsed = ProductSchema.safeParse(candidate);
    if (!parsed.success) {
      warnings.push("A legacy product was omitted because it failed canonical product validation.");
      return;
    }

    products.push(parsed.data);
  });

  return { products, warnings };
}
