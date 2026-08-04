import { describe, expect, it } from "vitest";
import { classifySerpApiFailure, warningForSerpApiFailure } from "./serpApiErrorClassifier";

describe("SerpAPI error classification", () => {
  it.each([
    [400, "SERPAPI_INVALID_REQUEST"], [401, "SERPAPI_UNAUTHORIZED"], [403, "SERPAPI_FORBIDDEN"], [500, "SERPAPI_PROVIDER_ERROR"]
  ] as const)("maps HTTP %s", (status, expected) => expect(classifySerpApiFailure({ httpStatus: status })).toBe(expected));
  it("distinguishes unambiguous quota exhaustion from rate limiting", () => {
    expect(classifySerpApiFailure({ httpStatus: 429, providerError: "quota exhausted" })).toBe("SERPAPI_QUOTA_EXHAUSTED");
    expect(classifySerpApiFailure({ httpStatus: 429, providerError: "temporarily rate limited" })).toBe("SERPAPI_RATE_LIMITED");
  });
  it.each([
    [{ error: { code: "ECONNABORTED" } }, "SERPAPI_TIMEOUT"],
    [{ error: { code: "ERR_CANCELED" } }, "SERPAPI_CANCELLED"],
    [{ error: { code: "ENOTFOUND" } }, "SERPAPI_NETWORK_ERROR"],
    [{ providerError: "bad request" }, "SERPAPI_PROVIDER_ERROR"],
    [{ metadataStatus: "Error" }, "SERPAPI_PROVIDER_ERROR"],
    [{}, "SERPAPI_INVALID_RESPONSE"]
  ] as const)("classifies safe failure metadata", (input, expected) => expect(classifySerpApiFailure(input)).toBe(expected));
  it("does not expose provider text in public warnings", () => {
    const warning = warningForSerpApiFailure("SERPAPI_UNAUTHORIZED", "Google Shopping");
    expect(warning).toBe("Google Shopping: SerpAPI authentication failed.");
    expect(warning).not.toContain("secret");
  });
});
