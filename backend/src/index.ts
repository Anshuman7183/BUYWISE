import { createApp } from "./app";
import { loadBackendEnvironment } from "./config/env";
import { resolveRuntimeConfiguration } from "./config/runtime";
import { createHttpServer, shutdownServer, startServer } from "./server";

loadBackendEnvironment();
const configuration = resolveRuntimeConfiguration();
const server = createHttpServer(createApp(configuration));
let shuttingDown = false;

async function shutdown(signal: string): Promise<void> {
  if (shuttingDown) return;
  shuttingDown = true;
  await shutdownServer(server);
  process.exitCode = signal === "SIGTERM" || signal === "SIGINT" ? 0 : 1;
}

process.once("SIGINT", () => { void shutdown("SIGINT"); });
process.once("SIGTERM", () => { void shutdown("SIGTERM"); });

startServer(server, configuration).then(() => {
  console.log("BUYWISE backend started.");
}).catch(() => {
  process.exitCode = 1;
});
