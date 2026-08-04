import type { ParsedRequirements, Product, ComparisonResponse } from "@buywise/contracts";
export type ComparisonOptions = { now?: () => Date; comparisonId?: () => string };
export type ProductComparisonExecutor = (products: Product[], requirements: ParsedRequirements) => ComparisonResponse;
