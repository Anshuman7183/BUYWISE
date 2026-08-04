import { z } from "zod";

const nullableNumber = z.union([z.number().finite(), z.string()]).nullable().optional();
const nullableString = z.string().nullable().optional();

const amazonResult = z.object({
  asin: nullableString,
  title: z.string().optional(),
  link: nullableString,
  link_clean: nullableString,
  thumbnail: nullableString,
  extracted_price: nullableNumber,
  extracted_original_price: nullableNumber,
  extracted_old_price: nullableNumber,
  rating: nullableNumber,
  reviews: nullableNumber,
  availability: nullableString,
  delivery: z.union([z.string(), z.array(z.string())]).nullable().optional(),
  stock: nullableString,
  snippet: nullableString,
  seller: nullableString,
  merchant: nullableString
}).passthrough();

export const AmazonResponseSchema = z.object({
  organic_results: z.array(amazonResult).optional(),
  search_results: z.array(amazonResult).optional(),
  error: z.string().optional(),
  search_metadata: z.object({ status: z.string().optional() }).passthrough().optional()
}).passthrough();

export type AmazonResponse = z.infer<typeof AmazonResponseSchema>;
