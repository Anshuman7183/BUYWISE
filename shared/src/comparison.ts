import { z } from "zod";
import { ParsedRequirementsSchema } from "./search.js";
import { ProductSchema } from "./product.js";

const Id = z.string().trim().min(1).max(200);
const NullableText = z.string().trim().min(1).max(240).nullable();
const Timestamp = z.string().datetime({ offset: true });

export const ComparisonRequestSchema = z.object({
  products: z.array(ProductSchema).min(2).max(4),
  requirements: ParsedRequirementsSchema,
  /** The original request, so a comparison ranks on the same words as the results. */
  query: z.string().trim().min(1).max(500).optional()
}).superRefine((request, ctx) => {
  const ids = new Set<string>();
  const keys = new Set<string>();
  request.products.forEach((product, index) => {
    if (ids.has(product.id)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Product IDs must be unique.", path: ["products", index, "id"] });
    ids.add(product.id);
    if (keys.has(product.canonicalKey)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Canonical keys must be unique.", path: ["products", index, "canonicalKey"] });
    keys.add(product.canonicalKey);
  });
});
export type ComparisonRequest = z.infer<typeof ComparisonRequestSchema>;

export const ComparisonValueSchema = z.object({ productId: Id, displayValue: NullableText, numericValue: z.number().finite().nullable(), status: z.enum(["best", "neutral", "unknown"]) }).strict();
export type ComparisonValue = z.infer<typeof ComparisonValueSchema>;
export const ComparisonCriterionSchema = z.object({ key: Id, label: z.string().trim().min(1).max(120), values: z.array(ComparisonValueSchema).max(20), bestProductIds: z.array(Id).max(4) }).strict();
export type ComparisonCriterion = z.infer<typeof ComparisonCriterionSchema>;
export const ComparisonRecommendationSchema = z.object({ productId: Id.nullable(), summary: z.string().trim().min(1).max(300).nullable(), reasons: z.array(z.string().trim().min(1).max(180)).max(3), tradeoffs: z.array(z.string().trim().min(1).max(180)).max(3) }).strict();
export type ComparisonRecommendation = z.infer<typeof ComparisonRecommendationSchema>;
export const ComparisonResponseSchema = z.object({ comparisonId: Id, products: z.array(ProductSchema).min(2).max(4), criteria: z.array(ComparisonCriterionSchema), recommendation: ComparisonRecommendationSchema, warnings: z.array(z.string().trim().min(1).max(240)), generatedAt: Timestamp }).superRefine((response, ctx) => {
  const productIds = response.products.map((product) => product.id);
  const allowed = new Set(productIds);
  if (new Set(productIds).size !== productIds.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Response product IDs must be unique.", path: ["products"] });
  response.criteria.forEach((criterion, criterionIndex) => {
    const values = criterion.values.map((value) => value.productId);
    if (new Set(values).size !== values.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Criterion product IDs must be unique.", path: ["criteria", criterionIndex, "values"] });
    if (values.some((id) => !allowed.has(id))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Criterion references an unknown product.", path: ["criteria", criterionIndex] });
    if (values.join("|") !== productIds.filter((id) => values.includes(id)).join("|")) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Criterion values must follow product order.", path: ["criteria", criterionIndex, "values"] });
    if (criterion.bestProductIds.some((id) => !allowed.has(id))) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Best product references an unknown product.", path: ["criteria", criterionIndex, "bestProductIds"] });
    if (new Set(criterion.bestProductIds).size !== criterion.bestProductIds.length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Best product IDs must be unique.", path: ["criteria", criterionIndex, "bestProductIds"] });
  });
  if (response.recommendation.productId !== null && !allowed.has(response.recommendation.productId)) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Recommendation references an unknown product.", path: ["recommendation", "productId"] });
  for (const field of ["reasons", "tradeoffs"] as const) if (new Set(response.recommendation[field]).size !== response.recommendation[field].length) ctx.addIssue({ code: z.ZodIssueCode.custom, message: "Recommendation text must be deduplicated.", path: ["recommendation", field] });
});
export type ComparisonResponse = z.infer<typeof ComparisonResponseSchema>;
