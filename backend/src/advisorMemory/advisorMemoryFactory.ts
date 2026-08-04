import { env, type AdvisorMemoryProvider } from "../config/env";
import { createRedisSessionClient } from "./redisClientFactory";
import { NoAdvisorSessionStore, RedisAdvisorSessionStore } from "./advisorSessionStore";
import type { AdvisorSessionStore, RedisSessionClient } from "./types";

export function createAdvisorSessionStore(provider: AdvisorMemoryProvider = env.ADVISOR_MEMORY_PROVIDER, overrides: { client?: RedisSessionClient; ttlSeconds?: number; now?: () => Date; uuid?: () => string } = {}): AdvisorSessionStore {
  if (provider !== "redis") return new NoAdvisorSessionStore();
  const client = overrides.client ?? createRedisSessionClient();
  const options = { client, ttlSeconds: overrides.ttlSeconds ?? env.ADVISOR_SESSION_TTL_SECONDS } as { client: RedisSessionClient; ttlSeconds: number; now?: () => Date; uuid?: () => string };
  if (overrides.now) options.now = overrides.now;
  if (overrides.uuid) options.uuid = overrides.uuid;
  return new RedisAdvisorSessionStore(options);
}
