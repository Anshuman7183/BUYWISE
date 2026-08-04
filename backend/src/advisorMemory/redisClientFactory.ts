import { createClient } from "redis";
import { env } from "../config/env";
import type { RedisSessionClient } from "./types";

export function createRedisSessionClient(url: string = env.REDIS_URL ?? ""): RedisSessionClient {
  if (!url.trim()) {
    return {
      isOpen: false,
      connect: async () => { throw Object.assign(new Error("Redis memory is not configured"), { code: "REDIS_URL_NOT_CONFIGURED" }); },
      get: async () => { throw Object.assign(new Error("Redis memory is not configured"), { code: "REDIS_URL_NOT_CONFIGURED" }); },
      set: async () => { throw Object.assign(new Error("Redis memory is not configured"), { code: "REDIS_URL_NOT_CONFIGURED" }); },
      del: async () => { throw Object.assign(new Error("Redis memory is not configured"), { code: "REDIS_URL_NOT_CONFIGURED" }); }
    };
  }
  // Disable automatic reconnects here: advisor requests must remain bounded and
  // represent Redis outages as recoverable memory failures rather than leaving
  // a connection attempt retrying indefinitely.
  const client = createClient({
    url,
    socket: {
      connectTimeout: env.REDIS_CONNECT_TIMEOUT_MS,
      reconnectStrategy: false
    }
  });
  client.on("error", () => undefined);
  return client as unknown as RedisSessionClient;
}
