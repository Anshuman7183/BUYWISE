import { describe, expect, it, vi } from "vitest";
import { diagnoseSerpApiAccount, interpretSerpApiAccount, parseSerpApiAccountInfo } from "./serpApiAccount";

const active = { account_status: "Active", searches_per_month: 100, plan_searches_left: 3, total_searches_left: 7, this_month_usage: 93, account_rate_limit_per_hour: 20, api_key: "hidden", account_id: "hidden", account_email: "hidden" };

describe("SerpAPI account diagnostic", () => {
  it("maps current account fields and prefers total quota", () => {
    const info = parseSerpApiAccountInfo(active);
    expect(info).toEqual({ accountStatus: "Active", searchesPerMonth: 100, planSearchesLeft: 3, totalSearchesLeft: 7, thisMonthUsage: 93, accountRateLimitPerHour: 20 });
    expect(interpretSerpApiAccount(true, info).quotaAvailable).toBe("yes");
  });
  it("falls back to plan quota and handles zero, nullable, and unknown status", () => {
    expect(interpretSerpApiAccount(true, parseSerpApiAccountInfo({ account_status: "active", total_searches_left: null, plan_searches_left: 2 })).remainingSearches).toBe(2);
    expect(interpretSerpApiAccount(true, parseSerpApiAccountInfo({ account_status: "Paused", total_searches_left: 0 })).quotaAvailable).toBe("no");
    expect(interpretSerpApiAccount(true, parseSerpApiAccountInfo({ account_status: null, total_searches_left: null })).quotaAvailable).toBe("unknown");
  });
  it("classifies missing and malformed account data safely", async () => {
    expect((await diagnoseSerpApiAccount(undefined, vi.fn())).failureCode).toBe("SERPAPI_KEY_NOT_CONFIGURED");
    expect(parseSerpApiAccountInfo({ account_status: 4 })).toBeNull();
    expect((await diagnoseSerpApiAccount("test", vi.fn().mockResolvedValue({ status: 401, data: {} }))).failureCode).toBe("SERPAPI_UNAUTHORIZED");
    expect((await diagnoseSerpApiAccount("test", vi.fn().mockResolvedValue({ status: 200, data: { account_status: "Active", total_searches_left: 1 } }))).accountStatus).toBe("active");
  });
  it("uses injected transport and never requires live HTTP in tests", async () => {
    const transport = vi.fn().mockResolvedValue({ status: 200, data: active });
    await diagnoseSerpApiAccount("test", transport);
    expect(transport).toHaveBeenCalledOnce();
    expect(transport).toHaveBeenCalledWith("test");
  });
});
