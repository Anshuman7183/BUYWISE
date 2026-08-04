import { describe, expect, it } from "vitest";
import type { ParsedRequirements } from "@buywise/contracts";
import { AdvisorMemoryError } from "./errors";
import { buildAdvisorContextFingerprint } from "./contextFingerprint";
import { advisorSessionKey, NoAdvisorSessionStore, RedisAdvisorSessionStore } from "./advisorSessionStore";
import { createAdvisorSessionStore } from "./advisorMemoryFactory";
import { createRedisSessionClient } from "./redisClientFactory";

const requirements: ParsedRequirements = { category: "laptop", budget: { min: null, max: 70000, currency: "INR" }, intendedUses: ["coding"], priorities: [], constraints: [] };
const products = [{ id: "p1", canonicalKey: "mock:p1" }, { id: "p2", canonicalKey: "mock:p2" }];
function fakeClient() {
  const values = new Map<string, string>();
  const expirations: Array<{ key: string; seconds: number }> = [];
  return { values, expirations, isOpen: true, connect: async () => undefined, get: async (key: string) => values.get(key) ?? null, set: async (key: string, value: string, options: { EX: number }) => { values.set(key, value); expirations.push({ key, seconds: options.EX }); }, del: async (key: string) => values.delete(key) ? 1 : 0 };
}

describe("advisor memory foundation", () => {
  it("defaults to a disabled store without creating a Redis client", async () => {
    const store = createAdvisorSessionStore("none");
    expect(store).toBeInstanceOf(NoAdvisorSessionStore);
    expect(await store.loadSession("not-a-uuid", "x".repeat(64))).toBeNull();
  });
  it("defers missing Redis URL failure until the Redis store is used", async () => {
    const store = createAdvisorSessionStore("redis", { client: createRedisSessionClient("") });
    await expect(store.createSession("f".repeat(64))).rejects.toMatchObject({ code: "ADVISOR_MEMORY_NOT_CONFIGURED" });
  });
  it("constructs a Redis-backed store without connecting at factory time", () => {
    let connected = false;
    const client = { ...fakeClient(), connect: async () => { connected = true; } };
    const store = createAdvisorSessionStore("redis", { client });
    expect(store).toBeInstanceOf(RedisAdvisorSessionStore);
    expect(connected).toBe(false);
  });
  it("fingerprints equivalent context deterministically and changes with identity", () => {
    const input = { originalQuery: " Best laptop ", requirements, products };
    expect(buildAdvisorContextFingerprint(input)).toBe(buildAdvisorContextFingerprint({ ...input, originalQuery: "best   laptop" }));
    expect(buildAdvisorContextFingerprint({ ...input, products: [products[1]!, products[0]!] })).not.toBe(buildAdvisorContextFingerprint(input));
    expect(buildAdvisorContextFingerprint(input)).toMatch(/^[a-f0-9]{64}$/);
  });
  it("creates, refreshes, bounds history, and preserves creation time", async () => {
    const client = fakeClient(); const now = new Date("2026-01-01T00:00:00.000Z");
    const store = new RedisAdvisorSessionStore({ client, ttlSeconds: 1800, now: () => now, uuid: () => "11111111-1111-4111-8111-111111111111" });
    const created = await store.createSession("a".repeat(64));
    expect(client.expirations.at(-1)).toEqual({ key: advisorSessionKey(created.sessionId), seconds: 1800 });
    let current = created;
    for (let index = 0; index < 4; index += 1) current = await store.appendTurn({ sessionId: created.sessionId, contextFingerprint: created.contextFingerprint, userMessage: `u${index}`, assistantMessage: `a${index}` });
    expect(current.createdAt).toBe(created.createdAt); expect(current.history).toHaveLength(6); expect(current.history[0]!.content).toBe("u1");
    expect((await store.loadSession(created.sessionId, created.contextFingerprint))?.history).toHaveLength(6);
  });
  it("clears corrupt records and treats context changes as misses", async () => {
    const client = fakeClient(); const store = new RedisAdvisorSessionStore({ client, ttlSeconds: 300, uuid: () => "22222222-2222-4222-8222-222222222222" });
    const created = await store.createSession("b".repeat(64));
    client.values.set(advisorSessionKey(created.sessionId), "not-json");
    expect(await store.loadSession(created.sessionId, created.contextFingerprint)).toBeNull(); expect(client.values.has(advisorSessionKey(created.sessionId))).toBe(false);
    const replacement = await store.createSession("c".repeat(64));
    expect(await store.loadSession(replacement.sessionId, "d".repeat(64))).toBeNull(); expect(client.values.has(advisorSessionKey(replacement.sessionId))).toBe(false);
  });
  it("surfaces Redis failures as safe typed errors", async () => {
    const client = { ...fakeClient(), get: async () => { throw Object.assign(new Error("redis://secret"), { code: "ETIMEDOUT" }); } };
    const store = new RedisAdvisorSessionStore({ client, ttlSeconds: 300 });
    await expect(store.loadSession("33333333-3333-4333-8333-333333333333", "e".repeat(64))).rejects.toMatchObject({ code: "ADVISOR_MEMORY_TIMEOUT" });
    try { await store.loadSession("33333333-3333-4333-8333-333333333333", "e".repeat(64)); } catch (error) { expect(error).toBeInstanceOf(AdvisorMemoryError); expect(String((error as Error).message)).not.toContain("redis://"); }
  });
});
