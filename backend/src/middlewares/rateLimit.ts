import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";
import { ApiErrorSchema } from "@buywise/contracts";

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/**
 * Protects the free quotas. Counts are kept in memory, so they reset when the server
 * restarts and are per server instance: enough for one small free host.
 */
export function createRateLimit(limits: { perMinute: number; perDay: number }, now: () => number = Date.now): RequestHandler {
  const visitors = new Map<string, { start: number; count: number }>();
  let day = { start: now(), count: 0 };

  return (req, res, next) => {
    const time = now();
    if (time - day.start >= DAY) day = { start: time, count: 0 };
    for (const [key, window] of visitors) if (time - window.start >= MINUTE) visitors.delete(key);

    const key = req.ip ?? "unknown";
    const visitor = visitors.get(key) ?? { start: time, count: 0 };
    const refuse = (seconds: number, message: string) => {
      res.set("Retry-After", String(seconds)).status(429).json(ApiErrorSchema.parse({ error: { code: "RATE_LIMITED", message, requestId: randomUUID(), details: null } }));
    };

    if (day.count >= limits.perDay) return refuse(Math.ceil((day.start + DAY - time) / 1000), "BUYWISE has reached its free limit for today. Please try again tomorrow.");
    if (visitor.count >= limits.perMinute) {
      const seconds = Math.ceil((visitor.start + MINUTE - time) / 1000);
      return refuse(seconds, `Too many requests. Please try again in ${seconds} seconds.`);
    }
    visitor.count += 1;
    day.count += 1;
    visitors.set(key, visitor);
    next();
  };
}
