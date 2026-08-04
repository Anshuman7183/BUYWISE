import axios from "axios";
import { env } from "../config/env";
import { diagnoseSerpApiAccount } from "../productSources/serpApiAccount";

async function main() {
  const diagnostic = await diagnoseSerpApiAccount(env.SERP_API_KEY, async (apiKey) => {
    const response = await axios.get("https://serpapi.com/account.json", { params: { api_key: apiKey }, timeout: env.SERPAPI_TIMEOUT_MS });
    return { status: response.status, data: response.data };
  });
  console.log(`key configured: ${diagnostic.keyConfigured ? "yes" : "no"}`);
  console.log(`account status: ${diagnostic.accountStatus}`);
  console.log(`search quota available: ${diagnostic.quotaAvailable}`);
  console.log(`remaining searches: ${diagnostic.remainingSearches ?? "unknown"}`);
  console.log(`rate limit per hour: ${diagnostic.rateLimitPerHour ?? "unknown"}`);
  console.log(`diagnostic status: ${diagnostic.failureCode ? "failed" : "success"}`);
  console.log(`failure classification: ${diagnostic.failureCode ?? "none"}`);
  if (diagnostic.failureCode) process.exitCode = 1;
}

void main();
