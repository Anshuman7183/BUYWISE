import http, { type Server } from "node:http";
import type { Express } from "express";
import type { RuntimeConfiguration } from "./config/runtime";

export function createHttpServer(app: Express): Server { return http.createServer(app); }
export function startServer(server: Server, config: RuntimeConfiguration): Promise<void> { return new Promise((resolve, reject) => { server.once("error", reject); server.listen(config.port, config.host, () => { server.off("error", reject); resolve(); }); }); }
export function shutdownServer(server: Server, timeoutMs = 10_000): Promise<void> { return new Promise((resolve) => { if (!server.listening) return resolve(); const timeout = setTimeout(resolve, timeoutMs); server.close(() => { clearTimeout(timeout); resolve(); }); }); }
