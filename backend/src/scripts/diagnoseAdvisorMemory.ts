import { env } from "../config/env";
import { AdvisorMemoryError, classifyAdvisorMemoryError } from "../advisorMemory/errors";
import { advisorSessionKey, RedisAdvisorSessionStore } from "../advisorMemory/advisorSessionStore";
import { createRedisSessionClient } from "../advisorMemory/redisClientFactory";
import type { AdvisorSessionRecord, RedisSessionClient } from "../advisorMemory/types";

export type AdvisorMemoryDiagnosticResult = {
  provider: "redis" | "none";
  urlConfigured: boolean;
  connection: "success" | "failed" | "not attempted";
  creation: "success" | "failed" | "not attempted";
  ttl: "yes" | "no" | "unknown";
  load: "success" | "failed" | "not attempted";
  slidingTtl: "passed" | "failed" | "unknown";
  append: "success" | "failed" | "not attempted";
  history: "passed" | "failed" | "not attempted";
  clear: "success" | "failed" | "not attempted";
  cleanup: "passed" | "failed" | "not attempted";
  durationMs: number;
  failureCode: string | null;
};

export type AdvisorMemoryDiagnosticOptions = {
  provider?: "redis" | "none";
  urlConfigured?: boolean;
  client?: RedisSessionClient;
  createClient?: () => RedisSessionClient;
  ttlSeconds?: number;
};

const fingerprint = "a".repeat(64);
const history = [{ role: "user" as const, content: "Which fictional option is cheaper?" }, { role: "assistant" as const, content: "The first fictional option has the lower supplied price." }];

function codeFor(error: unknown): string {
  if (error instanceof AdvisorMemoryError) return error.code;
  return classifyAdvisorMemoryError(error).code;
}

export async function runAdvisorMemoryDiagnostic(options: AdvisorMemoryDiagnosticOptions = {}): Promise<AdvisorMemoryDiagnosticResult> {
  const started = Date.now();
  const provider = options.provider ?? env.ADVISOR_MEMORY_PROVIDER;
  const urlConfigured = options.urlConfigured ?? Boolean(env.REDIS_URL?.trim());
  const result: AdvisorMemoryDiagnosticResult = { provider, urlConfigured, connection: "not attempted", creation: "not attempted", ttl: "unknown", load: "not attempted", slidingTtl: "unknown", append: "not attempted", history: "not attempted", clear: "not attempted", cleanup: "not attempted", durationMs: 0, failureCode: null };
  if (provider !== "redis") { result.durationMs = Date.now() - started; return result; }
  if (!urlConfigured) { result.failureCode = "ADVISOR_MEMORY_NOT_CONFIGURED"; result.durationMs = Date.now() - started; return result; }
  const client = options.client ?? options.createClient?.() ?? createRedisSessionClient();
  const store = new RedisAdvisorSessionStore({ client, ttlSeconds: options.ttlSeconds ?? env.ADVISOR_SESSION_TTL_SECONDS, uuid: () => "11111111-1111-4111-8111-111111111111" });
  let created: AdvisorSessionRecord | null = null;
  try {
    await client.connect();
    result.connection = "success";
    created = await store.createSession(fingerprint, history);
    result.creation = "success";
    const key = advisorSessionKey(created.sessionId);
    const ttlBefore = client.ttl ? await client.ttl(key) : -1;
    result.ttl = ttlBefore > 0 ? "yes" : "no";
    const loaded = await store.loadSession(created.sessionId, fingerprint);
    result.load = loaded ? "success" : "failed";
    const ttlAfterLoad = client.ttl ? await client.ttl(key) : -1;
    result.slidingTtl = ttlBefore > 0 && ttlAfterLoad > 0 ? "passed" : "unknown";
    await store.appendTurn({ sessionId: created.sessionId, contextFingerprint: fingerprint, userMessage: "Which fictional option is cheaper?", assistantMessage: "The first fictional option has the lower supplied price." });
    result.append = "success";
    const afterAppend = await store.loadSession(created.sessionId, fingerprint);
    result.history = afterAppend?.history.length === 4 ? "passed" : "failed";
    await store.clearSession(created.sessionId);
    result.clear = "success";
    result.cleanup = (await store.loadSession(created.sessionId, fingerprint)) === null ? "passed" : "failed";
  } catch (error) {
    result.failureCode = codeFor(error);
    if (result.connection === "not attempted") result.connection = "failed";
    else if (result.creation === "not attempted") result.creation = "failed";
    else if (result.load === "not attempted") result.load = "failed";
    else if (result.append === "not attempted") result.append = "failed";
    else if (result.clear === "not attempted") result.clear = "failed";
  } finally {
    if (created && result.clear !== "success") { try { await store.clearSession(created.sessionId); } catch { /* best-effort cleanup */ } }
    try { if (client.quit) await client.quit(); else if (client.disconnect) await client.disconnect(); } catch { /* cleanup remains safe */ }
    result.durationMs = Date.now() - started;
  }
  return result;
}

export function formatAdvisorMemoryDiagnostic(result: AdvisorMemoryDiagnosticResult): string {
  return [
    `Redis memory provider: ${result.provider}`,
    `Redis URL configured: ${result.urlConfigured ? "yes" : "no"}`,
    `Connection status: ${result.connection}`,
    `Session creation: ${result.creation}`,
    `TTL present: ${result.ttl}`,
    `Session load: ${result.load}`,
    `Sliding TTL check: ${result.slidingTtl}`,
    `Append turn: ${result.append}`,
    `History verification: ${result.history}`,
    `Session clear: ${result.clear}`,
    `Cleanup verification: ${result.cleanup}`,
    `Diagnostic duration: ${result.durationMs}ms`,
    `Failure classification: ${result.failureCode ?? "none"}`
  ].join("\n");
}

if (require.main === module) {
  void runAdvisorMemoryDiagnostic().then((result) => { console.log(formatAdvisorMemoryDiagnostic(result)); if (result.provider !== "redis" || result.failureCode || result.cleanup !== "passed") process.exitCode = 1; });
}
