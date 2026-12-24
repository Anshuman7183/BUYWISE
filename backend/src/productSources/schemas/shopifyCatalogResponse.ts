import { z } from "zod";

// Only the fields BUYWISE reads. Amounts are in the currency's smallest unit (paise for INR).
const money = z.object({ amount: z.number().int().nonnegative(), currency: z.string() });

const variant = z.object({
  id: z.string(),
  url: z.string().nullish(),
  price: money.nullish(),
  list_price: money.nullish(),
  availability: z.object({ available: z.boolean().nullish() }).nullish(),
  seller: z.object({ name: z.string().nullish(), domain: z.string().nullish() }).nullish()
});

export const ShopifyProductSchema = z.object({
  id: z.string(),
  title: z.string().trim().min(1),
  rating: z.object({ value: z.number(), scale_max: z.number(), count: z.number().int().nonnegative() }).nullish(),
  media: z.array(z.object({ type: z.string().nullish(), url: z.string().nullish() })).nullish(),
  metadata: z.object({ top_features: z.array(z.string()).nullish() }).nullish(),
  variants: z.array(variant).nullish()
});

export const ShopifyCatalogResponseSchema = z.object({
  error: z.object({ message: z.string().nullish() }).nullish(),
  result: z.object({ structuredContent: z.object({ products: z.array(z.unknown()), pagination: z.object({ has_next_page: z.boolean().nullish(), cursor: z.string().nullish() }).nullish() }) }).nullish()
});

export type ShopifyProduct = z.infer<typeof ShopifyProductSchema>;
