import { z } from "zod";
import { classifySerpApiFailure, type SerpApiFailureCode } from "./serpApiErrorClassifier";

const AccountResponseSchema = z.object({
  account_status: z.string().nullable().optional(),
  searches_per_month: z.number().finite().nullable().optional(),
  plan_searches_left: z.number().finite().nullable().optional(),
  total_searches_left: z.number().finite().nullable().optional(),
  this_month_usage: z.number().finite().nullable().optional(),
  account_rate_limit_per_hour: z.number().finite().nullable().optional()
}).passthrough();

export type SafeSerpApiAccountInfo = {
  accountStatus: string | null;
  searchesPerMonth: number | null;
  planSearchesLeft: number | null;
  totalSearchesLeft: number | null;
  thisMonthUsage: number | null;
  accountRateLimitPerHour: number | null;
};

export type SerpApiAccountDiagnostic = {
  keyConfigured: boolean;
  accountStatus: "active" | "inactive" | "unknown";
  quotaAvailable: "yes" | "no" | "unknown";
  remainingSearches: number | null;
  rateLimitPerHour: number | null;
  failureCode: SerpApiFailureCode | null;
};

export type AccountTransport = (apiKey: string) => Promise<{ status: number; data: unknown }>;

export function parseSerpApiAccountInfo(value: unknown): SafeSerpApiAccountInfo | null {
  const parsed = AccountResponseSchema.safeParse(value);
  if (!parsed.success) return null;
  return {
    accountStatus: parsed.data.account_status ?? null,
    searchesPerMonth: parsed.data.searches_per_month ?? null,
    planSearchesLeft: parsed.data.plan_searches_left ?? null,
    totalSearchesLeft: parsed.data.total_searches_left ?? null,
    thisMonthUsage: parsed.data.this_month_usage ?? null,
    accountRateLimitPerHour: parsed.data.account_rate_limit_per_hour ?? null
  };
}

export function interpretSerpApiAccount(keyConfigured: boolean, info: SafeSerpApiAccountInfo | null, failureCode: SerpApiFailureCode | null = null): SerpApiAccountDiagnostic {
  if (!keyConfigured) return { keyConfigured: false, accountStatus: "unknown", quotaAvailable: "unknown", remainingSearches: null, rateLimitPerHour: null, failureCode: "SERPAPI_KEY_NOT_CONFIGURED" };
  const status = info?.accountStatus?.toLowerCase();
  const remaining = info?.totalSearchesLeft ?? info?.planSearchesLeft ?? null;
  return {
    keyConfigured: true,
    accountStatus: status === "active" ? "active" : status ? "inactive" : "unknown",
    quotaAvailable: remaining === null ? "unknown" : remaining > 0 ? "yes" : "no",
    remainingSearches: remaining,
    rateLimitPerHour: info?.accountRateLimitPerHour ?? null,
    failureCode
  };
}

export async function diagnoseSerpApiAccount(key: string | undefined, transport: AccountTransport): Promise<SerpApiAccountDiagnostic> {
  if (!key?.trim()) return interpretSerpApiAccount(false, null);
  try {
    const response = await transport(key);
    if (response.status < 200 || response.status >= 300) {
      return interpretSerpApiAccount(true, null, classifySerpApiFailure({ httpStatus: response.status }));
    }
    const info = parseSerpApiAccountInfo(response.data);
    return interpretSerpApiAccount(true, info, info ? null : "SERPAPI_INVALID_RESPONSE");
  } catch (error) {
    return interpretSerpApiAccount(true, null, classifySerpApiFailure({ error }));
  }
}
