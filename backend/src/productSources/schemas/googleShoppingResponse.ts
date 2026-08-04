import { z } from "zod";

const nullableNumber = z.union([z.number().finite(), z.string()]).nullable().optional();
const nullableString = z.string().nullable().optional();
const shoppingResult = z.object({
  product_id: nullableString,
  title: z.string().optional(),
  source: nullableString,
  extracted_price: nullableNumber,
  extracted_old_price: nullableNumber,
  extracted_original_price: nullableNumber,
  price: nullableString,
  old_price: nullableString,
  rating: nullableNumber,
  reviews: nullableNumber,
  link: nullableString,
  product_link: nullableString,
  thumbnail: nullableString,
  delivery: nullableString,
  snippet: nullableString
}).passthrough();

export const GoogleShoppingResponseSchema = z.object({
  shopping_results: z.array(shoppingResult).optional(),
  categorized_shopping_results: z.array(z.object({ shopping_results: z.array(shoppingResult).optional() }).passthrough()).optional(),
  error: z.string().optional(),
  search_metadata: z.object({ status: z.string().optional() }).passthrough().optional()
}).passthrough();
export type GoogleShoppingResponse = z.infer<typeof GoogleShoppingResponseSchema>;
