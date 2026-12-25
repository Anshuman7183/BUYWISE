/**
 * Signed requests (RFC 9421, ECDSA P-256), as Shopify's catalog accepts them
 * instead of a client ID: https://shopify.dev/docs/agents/profiles/auth-and-rate-limiting
 * The public half of the key is published in the agent profile under "keys".
 */
import crypto from "node:crypto";

/** The private key as kept in .env: base64 of its PKCS#8 DER form, on one line. */
export const loadSigningKey = (value: string): crypto.KeyObject =>
  crypto.createPrivateKey({ key: Buffer.from(value, "base64"), format: "der", type: "pkcs8" });

/** The public key as published. Its id is the RFC 7638 thumbprint, so nothing else needs configuring. */
export function publicJwk(privateKey: crypto.KeyObject) {
  const { crv, kty, x, y } = crypto.createPublicKey(privateKey).export({ format: "jwk" });
  const kid = crypto.createHash("sha256").update(JSON.stringify({ crv, kty, x, y })).digest("base64url");
  return { kid, kty, crv, x, y, use: "sig", alg: "ES256" };
}

/** Headers for a POST whose body is sent as exactly these bytes. */
export function signRequest(body: Buffer, url: string, profileUrl: string, privateKey: crypto.KeyObject): Record<string, string> {
  const { host, pathname } = new URL(url);
  const headers = {
    "Content-Type": "application/json",
    "Content-Digest": `sha-256=:${crypto.createHash("sha256").update(body).digest("base64")}:`,
    "UCP-Agent": `profile="${profileUrl}"`
  };
  const covered: Array<[string, string]> = [
    ["@method", "POST"], ["@authority", host], ["@path", pathname],
    ["content-digest", headers["Content-Digest"]], ["content-type", headers["Content-Type"]], ["ucp-agent", headers["UCP-Agent"]]
  ];
  const params = `(${covered.map(([name]) => `"${name}"`).join(" ")});keyid="${publicJwk(privateKey).kid}"`;
  const base = [...covered.map(([name, value]) => `"${name}": ${value}`), `"@signature-params": ${params}`].join("\n");
  const signature = crypto.sign("sha256", Buffer.from(base), { key: privateKey, dsaEncoding: "ieee-p1363" });
  return { ...headers, "Signature-Input": `sig1=${params}`, Signature: `sig1=:${signature.toString("base64")}:` };
}
