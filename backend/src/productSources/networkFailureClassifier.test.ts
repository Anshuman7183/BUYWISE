import { describe, expect, it } from "vitest";
import { classifyNetworkFailure } from "./networkFailureClassifier";

describe("network failure classifier", () => {
  it.each([
    ["ENOTFOUND", "DNS_NOT_FOUND"], ["EAI_AGAIN", "DNS_TEMPORARY_FAILURE"],
    ["ECONNREFUSED", "CONNECTION_REFUSED"], ["ECONNRESET", "CONNECTION_RESET"],
    ["ETIMEDOUT", "CONNECTION_TIMEOUT"], ["CERT_HAS_EXPIRED", "TLS_CERTIFICATE_ERROR"],
    ["ERR_TLS_CERT_ALTNAME_INVALID", "TLS_CERTIFICATE_ERROR"], ["EPROTO", "TLS_HANDSHAKE_ERROR"],
    ["EPROXY", "PROXY_CONNECTION_FAILED"], ["ENETUNREACH", "NETWORK_UNREACHABLE"]
  ] as const)("classifies %s safely", (code, expected) => expect(classifyNetworkFailure({ code })).toBe(expected));
  it("classifies proxy messages and unknown errors without exposing them", () => {
    expect(classifyNetworkFailure({ message: "proxy credentials should not be printed" })).toBe("PROXY_CONNECTION_FAILED");
    expect(classifyNetworkFailure({ code: "OTHER" })).toBe("UNKNOWN_NETWORK_ERROR");
  });
});
