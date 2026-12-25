import type { ParsedRequirements, Product, ComparisonResponse } from "@buywise/contracts";
export type ComparisonOptions = { now?: () => Date; comparisonId?: () => string; query?: string | undefined };
export type ProductComparisonExecutor = (products: Product[], requirements: ParsedRequirements, options?: ComparisonOptions) => ComparisonResponse;
