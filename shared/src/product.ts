import { z } from "zod";

const RequiredString = z.string().trim().min(1);
const HttpUrl = z.url({ protocol: /^https?$/ });
const NullableHttpUrl = HttpUrl.nullable();
const NullableNonNegativeNumber = z.number().finite().nonnegative().nullable();

export const ProductSchema = z.object({
  id: RequiredString,
  canonicalKey: RequiredString,

  title: RequiredString,
  brand: RequiredString.nullable(),
  model: RequiredString.nullable(),
  category: RequiredString.nullable(),

  source: RequiredString,
  merchant: RequiredString,
  seller: RequiredString.nullable(),

  price: NullableNonNegativeNumber,
  originalPrice: NullableNonNegativeNumber,
  currency: z.literal("INR"),

  rating: z.number().finite().min(0).max(5).nullable(),
  reviewCount: z.number().int().nonnegative().nullable(),
  availability: RequiredString.nullable(),

  imageUrl: NullableHttpUrl,
  productUrl: HttpUrl,

  specifications: z.record(z.string(), z.string()),

  fetchedAt: z.string().datetime({ offset: true }),
  /** A reason to ask the seller about the item's condition. Not a claim that it is used. */
  conditionNote: RequiredString.optional(),
  /** Which stated requirement this product misses. Only on close matches. */
  doesNotMatch: RequiredString.optional(),
  /** Why this cheaper product is worth a look beside a much dearer top pick. */
  bestValue: RequiredString.optional(),

  dataCompleteness: z.number().finite().min(0).max(1)
});

export type Product = z.infer<typeof ProductSchema>;
