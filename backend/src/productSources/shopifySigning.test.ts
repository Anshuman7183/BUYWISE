import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { loadSigningKey, publicJwk, signRequest } from "./sources/shopifySigning";

const pair = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
const key = loadSigningKey(pair.privateKey.export({ format: "der", type: "pkcs8" }).toString("base64"));
const url = "https://catalog.shopify.com/api/ucp/mcp";
const profile = "https://example.com/agent.json";

/** Rebuilds the signature base from what a server receives, and checks it with the public key. */
function accepts(body: Buffer, headers: Record<string, string>): boolean {
  const digest = `sha-256=:${crypto.createHash("sha256").update(body).digest("base64")}:`;
  if (digest !== headers["Content-Digest"]) return false;
  const params = headers["Signature-Input"]!.slice("sig1=".length);
  const values: Record<string, string> = { "@method": "POST", "@authority": "catalog.shopify.com", "@path": "/api/ucp/mcp", "content-digest": headers["Content-Digest"]!, "content-type": headers["Content-Type"]!, "ucp-agent": headers["UCP-Agent"]! };
  const names = [...params.slice(0, params.indexOf(")")).matchAll(/"([^"]+)"/g)].map((match) => match[1]!);
  const base = [...names.map((name) => `"${name}": ${values[name]}`), `"@signature-params": ${params}`].join("\n");
  const signature = Buffer.from(headers.Signature!.slice("sig1=:".length, -1), "base64");
  const jwk = publicJwk(key);
  return signature.length === 64 && params.includes(`keyid="${jwk.kid}"`)
    && crypto.verify("sha256", Buffer.from(base), { key: crypto.createPublicKey({ key: jwk as never, format: "jwk" }), dsaEncoding: "ieee-p1363" }, signature);
}

describe("Shopify request signing", () => {
  const body = Buffer.from(JSON.stringify({ jsonrpc: "2.0", id: 1 }));
  it("signs a request that verifies with the published key", () => {
    expect(accepts(body, signRequest(body, url, profile, key))).toBe(true);
  });
  it("fails when the body is changed", () => {
    expect(accepts(Buffer.from('{"jsonrpc":"2.0","id":2}'), signRequest(body, url, profile, key))).toBe(false);
  });
  it("publishes no private part", () => {
    expect(Object.keys(publicJwk(key))).not.toContain("d");
  });
});
