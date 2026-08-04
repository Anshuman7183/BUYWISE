export type ProductSourceErrorCode = "SOURCE_CONFIGURATION_ERROR" | "SOURCE_TIMEOUT" | "SOURCE_UNAVAILABLE" | "SOURCE_INVALID_RESPONSE" | "SOURCE_REQUEST_FAILED" | "SOURCE_ABORTED";

export class ProductSourceError extends Error {
  constructor(readonly code: ProductSourceErrorCode, readonly source: string, message: string, readonly cause?: unknown) {
    super(message);
    this.name = "ProductSourceError";
  }
}
