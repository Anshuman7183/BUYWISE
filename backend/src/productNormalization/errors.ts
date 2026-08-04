export class ProductNormalizationError extends Error {
  constructor(message: string) { super(message); this.name = "ProductNormalizationError"; }
}
