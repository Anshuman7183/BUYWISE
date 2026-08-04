import type { AdvisorHistoryMessage } from "@buywise/contracts";

export type { AdvisorHistoryMessage };

export type AdvisorSessionRecord = {
  version: 1;
  sessionId: string;
  contextFingerprint: string;
  history: AdvisorHistoryMessage[];
  createdAt: string;
  updatedAt: string;
};

export type AdvisorSessionStore = {
  createSession(contextFingerprint: string, initialHistory?: AdvisorHistoryMessage[]): Promise<AdvisorSessionRecord>;
  loadSession(sessionId: string, contextFingerprint: string): Promise<AdvisorSessionRecord | null>;
  appendTurn(input: { sessionId: string; contextFingerprint: string; userMessage: string; assistantMessage: string }): Promise<AdvisorSessionRecord>;
  clearSession(sessionId: string): Promise<void>;
};

export type RedisSessionClient = {
  isOpen?: boolean;
  connect(): Promise<void>;
  get(key: string): Promise<string | null>;
  set(key: string, value: string, options: { EX: number }): Promise<unknown>;
  del(key: string): Promise<number>;
  ttl?(key: string): Promise<number>;
  quit?(): Promise<void>;
  disconnect?(): Promise<void> | void;
};

export type AdvisorMemoryProvider = "none" | "redis";
