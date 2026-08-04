import { randomUUID } from "node:crypto";
import { AdvisorHistoryMessageSchema } from "@buywise/contracts";
import { AdvisorSessionRecordSchema, StoredHistoryMessageSchema } from "./schemas";
import { AdvisorMemoryError, classifyAdvisorMemoryError } from "./errors";
import type { AdvisorSessionRecord, AdvisorSessionStore, RedisSessionClient } from "./types";

const KEY_PREFIX = "buywise:advisor:session:v1:";
const MAX_HISTORY = 6;
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type AdvisorSessionStoreOptions = { client: RedisSessionClient; ttlSeconds: number; now?: () => Date; uuid?: () => string };

export function advisorSessionKey(sessionId: string): string { return `${KEY_PREFIX}${sessionId}`; }
function validSessionId(value: string): boolean { return SESSION_ID.test(value); }
function timestamp(now: () => Date): string { return now().toISOString(); }
function safeMessage(value: string): string {
  const parsed = AdvisorHistoryMessageSchema.shape.content.safeParse(value);
  if (!parsed.success) throw new AdvisorMemoryError("ADVISOR_MEMORY_REQUEST_FAILED");
  return parsed.data;
}

export class RedisAdvisorSessionStore implements AdvisorSessionStore {
  private readonly client: RedisSessionClient;
  private readonly ttlSeconds: number;
  private readonly now: () => Date;
  private readonly uuid: () => string;
  constructor(options: AdvisorSessionStoreOptions) { this.client = options.client; this.ttlSeconds = options.ttlSeconds; this.now = options.now ?? (() => new Date()); this.uuid = options.uuid ?? randomUUID; }
  private async connected(): Promise<RedisSessionClient> { if (!this.client.isOpen) await this.client.connect(); return this.client; }
  private async write(record: AdvisorSessionRecord): Promise<void> { try { await (await this.connected()).set(advisorSessionKey(record.sessionId), JSON.stringify(record), { EX: this.ttlSeconds }); } catch (error) { throw classifyAdvisorMemoryError(error); } }
  async createSession(contextFingerprint: string, initialHistory: AdvisorSessionRecord["history"] = []): Promise<AdvisorSessionRecord> { const history = initialHistory.map((message) => StoredHistoryMessageSchema.parse(message)).slice(-MAX_HISTORY); const now = timestamp(this.now); const record: AdvisorSessionRecord = { version: 1, sessionId: this.uuid(), contextFingerprint, history, createdAt: now, updatedAt: now }; if (!validSessionId(record.sessionId)) throw new AdvisorMemoryError("ADVISOR_MEMORY_REQUEST_FAILED"); await this.write(record); return record; }
  async loadSession(sessionId: string, contextFingerprint: string): Promise<AdvisorSessionRecord | null> {
    if (!validSessionId(sessionId)) return null;
    let raw: string | null;
    try { raw = await (await this.connected()).get(advisorSessionKey(sessionId)); } catch (error) { throw classifyAdvisorMemoryError(error); }
    if (!raw) return null;
    let decoded: unknown;
    try { decoded = JSON.parse(raw); } catch { decoded = null; }
    const parsed = AdvisorSessionRecordSchema.safeParse(decoded);
    if (!parsed.success) { try { await (await this.connected()).del(advisorSessionKey(sessionId)); } catch { /* corrupt data remains a miss */ } return null; }
    if (parsed.data.contextFingerprint !== contextFingerprint) { await this.clearSession(sessionId); return null; }
    const record = { ...parsed.data, history: [...parsed.data.history] };
    await this.write(record);
    return record;
  }
  async appendTurn(input: { sessionId: string; contextFingerprint: string; userMessage: string; assistantMessage: string }): Promise<AdvisorSessionRecord> {
    if (!validSessionId(input.sessionId)) throw new AdvisorMemoryError("ADVISOR_MEMORY_REQUEST_FAILED");
    const current = await this.loadSession(input.sessionId, input.contextFingerprint);
    if (!current) throw new AdvisorMemoryError("ADVISOR_MEMORY_CONTEXT_MISMATCH");
    const history = [...current.history, { role: "user" as const, content: safeMessage(input.userMessage) }, { role: "assistant" as const, content: safeMessage(input.assistantMessage) }].slice(-MAX_HISTORY);
    const record = { ...current, history, updatedAt: timestamp(this.now) };
    await this.write(record);
    return record;
  }
  async clearSession(sessionId: string): Promise<void> { if (!validSessionId(sessionId)) return; try { await (await this.connected()).del(advisorSessionKey(sessionId)); } catch (error) { throw classifyAdvisorMemoryError(error); } }
}

export class NoAdvisorSessionStore implements AdvisorSessionStore {
  async createSession(contextFingerprint: string, initialHistory: AdvisorSessionRecord["history"] = []): Promise<AdvisorSessionRecord> { const now = new Date().toISOString(); return { version: 1, sessionId: randomUUID(), contextFingerprint, history: initialHistory.slice(-MAX_HISTORY), createdAt: now, updatedAt: now }; }
  async loadSession(): Promise<AdvisorSessionRecord | null> { return null; }
  async appendTurn(input: { sessionId: string; contextFingerprint: string; userMessage: string; assistantMessage: string }): Promise<AdvisorSessionRecord> { throw new AdvisorMemoryError("ADVISOR_MEMORY_NOT_CONFIGURED"); }
  async clearSession(): Promise<void> { return; }
}
