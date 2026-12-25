import { z } from "zod";
import { ParsedRequirementsSchema } from "./search.js";
import { ProductSchema } from "./product.js";

const RequiredString = z.string().trim().min(1);
const NullableString = RequiredString.nullable();
const Timestamp = z.string().datetime({ offset: true });

export const RecommendationSourceSchema = z.object({
  name: RequiredString,
  status: z.enum(["success", "partial", "failed"]),
  productCount: z.number().int().nonnegative(),
  message: NullableString
});

export type RecommendationSource = z.infer<typeof RecommendationSourceSchema>;

export const RecommendationProductExplanationSchema = z.object({
  productId: RequiredString,
  summary: z.string().trim().min(1).max(500),
  strengths: z.array(z.string().trim().min(1).max(180)).max(3),
  tradeoffs: z.array(z.string().trim().min(1).max(180)).max(3)
}).strict();

export type RecommendationProductExplanation = z.infer<typeof RecommendationProductExplanationSchema>;

export const RecommendationExplanationSchema = z.object({
  overview: z.string().trim().min(1).max(700),
  products: z.array(RecommendationProductExplanationSchema)
}).strict();

export type RecommendationExplanation = z.infer<typeof RecommendationExplanationSchema>;

export const RecommendationResponseSchema = z.object({
  requestId: RequiredString,
  query: RequiredString,
  requirements: ParsedRequirementsSchema,
  products: z.array(ProductSchema),
  /** Up to 10% above the maximum budget. Never mixed into `products`. */
  slightlyOverBudget: z.array(ProductSchema).optional(),
  /** Products in budget that miss a stated requirement. Never mixed into `products`. */
  closeMatches: z.array(ProductSchema).optional(),
  summary: NullableString,
  /** What turned the request into requirements. */
  reader: z.enum(["gemini", "rules"]).optional(),
  /** Set when the demo catalogue doesn't cover the product: requests it does cover. */
  demoExamples: z.array(RequiredString).optional(),
  explanation: RecommendationExplanationSchema.nullable(),
  warnings: z.array(z.string().trim().min(1)),
  sources: z.array(RecommendationSourceSchema),
  generatedAt: Timestamp
}).superRefine((response, ctx) => {
  if (!response.explanation) return;
  const productIds = new Set(response.products.map((product) => product.id));
  const explanationIds = new Set<string>();
  let lastProductIndex = -1;
  for (const explanation of response.explanation.products) {
    if (explanationIds.has(explanation.productId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Explanation product IDs must be unique.", path: ["explanation", "products"] });
    }
    explanationIds.add(explanation.productId);
    if (!productIds.has(explanation.productId)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Explanation product ID is not present in products.", path: ["explanation", "products"] });
      continue;
    }
    const productIndex = response.products.findIndex((product) => product.id === explanation.productId);
    if (productIndex < lastProductIndex) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Explanation products must follow recommendation order.", path: ["explanation", "products"] });
    }
    lastProductIndex = productIndex;
  }
});

export type RecommendationResponse = z.infer<typeof RecommendationResponseSchema>;
