import { z } from "zod";

const TrimmedStringArray = z.array(z.string()).transform((values) => [
  ...new Set(values.map((value) => value.trim()).filter(Boolean))
]);

const NullableTrimmedString = z.string().trim().min(1).nullable();
const NonNegativeNullableNumber = z.number().finite().nonnegative().nullable();

export const RecommendationRequestSchema = z.object({
  query: z.string().trim().min(1).max(500)
});

export type RecommendationRequest = z.infer<typeof RecommendationRequestSchema>;

export const ParsedRequirementsSchema = z.object({
  category: NullableTrimmedString,
  /** Names the product type goes by, for example ["mixer grinder", "mixie"]. */
  productTerms: TrimmedStringArray.optional(),
  /** The reader's rough lowest price for a genuine new one. Used only to spot impossible budgets; never shown. */
  typicalMinimumPrice: NonNegativeNullableNumber.optional(),
  budget: z.object({
    min: NonNegativeNullableNumber,
    max: NonNegativeNullableNumber,
    currency: z.literal("INR")
  }).refine(
    ({ min, max }) => min === null || max === null || min <= max,
    { message: "Budget minimum cannot be greater than budget maximum", path: ["min"] }
  ),
  intendedUses: TrimmedStringArray,
  priorities: TrimmedStringArray,
  constraints: TrimmedStringArray
});

export type ParsedRequirements = z.infer<typeof ParsedRequirementsSchema>;
