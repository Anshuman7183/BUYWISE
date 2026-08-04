import axios from "axios";
import dns from "node:dns/promises";
import https from "node:https";
import { classifyNetworkFailure, type NetworkFailureCode } from "../productSources/networkFailureClassifier";

const HOSTNAME = "serpapi.com";
const TIMEOUT_MS = 5000;

type ProbeResult = { received: boolean; status?: number; failure?: NetworkFailureCode };

async function probeDns(): Promise<ProbeResult> {
  try { await dns.lookup(HOSTNAME); return { received: true }; } catch (error) { return { received: false, failure: classifyNetworkFailure(error) }; }
}

function probeNodeHttps(): Promise<ProbeResult> {
  return new Promise((resolve) => {
    let settled = false;
    const finish = (result: ProbeResult) => { if (!settled) { settled = true; resolve(result); } };
    const request = https.request({ hostname: HOSTNAME, path: "/", method: "GET", timeout: TIMEOUT_MS }, (response) => {
      response.resume();
      finish(response.statusCode === undefined ? { received: true } : { received: true, status: response.statusCode });
    });
    request.on("timeout", () => { request.destroy(Object.assign(new Error("timeout"), { code: "ETIMEDOUT" })); });
    request.on("error", (error) => finish({ received: false, failure: classifyNetworkFailure(error) }));
    request.end();
  });
}

async function probeAxios(): Promise<ProbeResult> {
  try {
    const response = await axios.get(`https://${HOSTNAME}/`, { timeout: TIMEOUT_MS, validateStatus: () => true });
    return { received: true, status: response.status };
  } catch (error) {
    return { received: false, failure: classifyNetworkFailure(error) };
  }
}

function family(status: number | undefined): string {
  if (status === undefined) return "unknown";
  return `${Math.floor(status / 100)}xx`;
}

async function main() {
  const dnsResult = await probeDns();
  console.log(`DNS: ${dnsResult.received ? "success" : "failed"}`);
  console.log(`DNS classification: ${dnsResult.failure ?? "none"}`);

  const nodeResult: ProbeResult = dnsResult.received ? await probeNodeHttps() : { received: false, ...(dnsResult.failure ? { failure: dnsResult.failure } : {}) };
  const axiosResult: ProbeResult = dnsResult.received ? await probeAxios() : { received: false, ...(dnsResult.failure ? { failure: dnsResult.failure } : {}) };
  const executionBlocked = dnsResult.received && !nodeResult.received && !axiosResult.received;
  const nodeFailure = executionBlocked ? "EXECUTION_ENVIRONMENT_BLOCKED" : nodeResult.failure;
  const axiosFailure = executionBlocked ? "EXECUTION_ENVIRONMENT_BLOCKED" : axiosResult.failure;
  console.log(`Node HTTPS: ${nodeResult.received ? "success" : "failed"}`);
  console.log(`HTTP reachable: ${nodeResult.received ? "yes" : "no"}`);
  console.log(`TLS established: ${nodeResult.received ? "yes" : "unknown"}`);
  console.log(`HTTP status family: ${family(nodeResult.status)}`);
  console.log(`failure classification: ${nodeFailure ?? "none"}`);
  console.log(`Axios reachability: ${axiosResult.received ? "success" : "failed"}`);
  console.log(`HTTP response received: ${axiosResult.received ? "yes" : "no"}`);
  console.log(`failure classification: ${axiosFailure ?? "none"}`);

  console.log(`HTTP_PROXY configured: ${process.env.HTTP_PROXY ? "yes" : "no"}`);
  console.log(`HTTPS_PROXY configured: ${process.env.HTTPS_PROXY ? "yes" : "no"}`);
  console.log(`NO_PROXY configured: ${process.env.NO_PROXY ? "yes" : "no"}`);
  console.log(`ALL_PROXY configured: ${process.env.ALL_PROXY ? "yes" : "no"}`);
  console.log(`custom CA configured: ${process.env.NODE_EXTRA_CA_CERTS ? "yes" : "no"}`);
  console.log(`unsafe TLS override configured: ${process.env.NODE_TLS_REJECT_UNAUTHORIZED === "0" ? "yes" : "no"}`);
}

void main();
