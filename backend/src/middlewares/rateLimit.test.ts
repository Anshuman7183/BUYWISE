import express from "express";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createRateLimit } from "./rateLimit";

const build = (now: () => number, perMinute = 2, perDay = 100) =>
  express().set("trust proxy", true).use(createRateLimit({ perMinute, perDay }, now), (_req, res) => res.json({ ok: true }));
const from = (app: express.Express, ip: string) => request(app).get("/").set("X-Forwarded-For", ip);

describe("rate limit", () => {
  it("stops one visitor without affecting another, then recovers", async () => {
    let time = 0; const app = build(() => time);
    await from(app, "1.1.1.1"); await from(app, "1.1.1.1");
    const limited = await from(app, "1.1.1.1");
    expect(limited.status).toBe(429);
    expect(limited.headers["retry-after"]).toBe("60");
    expect(limited.body.error.message).toMatch(/try again/i);
    expect((await from(app, "2.2.2.2")).status).toBe(200);
    time = 60_000;
    expect((await from(app, "1.1.1.1")).status).toBe(200);
  });
  it("has a daily limit across all visitors", async () => {
    const app = build(() => 0, 10, 2);
    await from(app, "1.1.1.1"); await from(app, "2.2.2.2");
    const limited = await from(app, "3.3.3.3");
    expect(limited.status).toBe(429);
    expect(limited.body.error.message).toMatch(/today/i);
  });
});
