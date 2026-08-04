import { describe, expect, it } from "vitest";
import type { RedisSessionClient } from "../advisorMemory";
import { formatAdvisorMemoryDiagnostic, runAdvisorMemoryDiagnostic } from "./diagnoseAdvisorMemory";

function fakeClient(): RedisSessionClient & { values: Map<string, string>; ttlCalls: number; closed: boolean } {
  const values = new Map<string, string>();
  let ttlCalls = 0;
  const client = {
    isOpen: false,
    values,
    ttlCalls,
    closed: false,
    connect: async () => { client.isOpen = true; },
    get: async (key: string) => values.get(key) ?? null,
    set: async (key: string, value: string) => { values.set(key, value); },
    del: async (key: string) => values.delete(key) ? 1 : 0,
    ttl: async () => { client.ttlCalls += 1; return 300; },
    quit: async () => { client.closed = true; }
  };
  return client;
}

describe("advisor memory diagnostic", () => {
  it("stops safely before connecting when Redis is not configured", async () => {
    let connected = false;
    const result = await runAdvisorMemoryDiagnostic({ provider: "redis", urlConfigured: false, createClient: () => ({ ...fakeClient(), connect: async () => { connected = true; } }) });
    expect(result.failureCode).toBe("ADVISOR_MEMORY_NOT_CONFIGURED"); expect(result.connection).toBe("not attempted"); expect(connected).toBe(false);
  });
  it("supports the complete lifecycle and closes the injected client", async () => {
    const client = fakeClient(); const result = await runAdvisorMemoryDiagnostic({ provider: "redis", urlConfigured: true, client, ttlSeconds: 300 });
    expect(result.connection).toBe("success"); expect(result.creation).toBe("success"); expect(result.ttl).toBe("yes"); expect(result.load).toBe("success"); expect(result.slidingTtl).toBe("passed"); expect(result.append).toBe("success"); expect(result.history).toBe("passed"); expect(result.clear).toBe("success"); expect(result.cleanup).toBe("passed"); expect(client.closed).toBe(true); expect(client.ttlCalls).toBeGreaterThan(0);
  });
  it("reports safe output without diagnostic secrets or messages", () => {
    const output = formatAdvisorMemoryDiagnostic({ provider: "redis", urlConfigured: true, connection: "failed", creation: "not attempted", ttl: "unknown", load: "not attempted", slidingTtl: "unknown", append: "not attempted", history: "not attempted", clear: "not attempted", cleanup: "not attempted", durationMs: 1, failureCode: "ADVISOR_MEMORY_UNAVAILABLE" });
    expect(output).toContain("Failure classification: ADVISOR_MEMORY_UNAVAILABLE"); expect(output).not.toMatch(/redis:\/\//i); expect(output).not.toContain("fictional");
  });
  it("does not connect in none mode", async () => {
    let connected = false; const result = await runAdvisorMemoryDiagnostic({ provider: "none", urlConfigured: true, createClient: () => ({ ...fakeClient(), connect: async () => { connected = true; } }) });
    expect(result.connection).toBe("not attempted"); expect(connected).toBe(false);
  });
  it("closes the client after a connection failure", async () => {
    const client = fakeClient();
    client.connect = async () => { throw Object.assign(new Error("unavailable"), { code: "ECONNREFUSED" }); };
    const result = await runAdvisorMemoryDiagnostic({ provider: "redis", urlConfigured: true, client });
    expect(result.connection).toBe("failed");
    expect(result.failureCode).toBe("ADVISOR_MEMORY_UNAVAILABLE");
    expect(client.closed).toBe(true);
  });
});
