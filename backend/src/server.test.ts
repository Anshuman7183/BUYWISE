import http from "node:http";
import { describe, expect, it } from "vitest";
import { shutdownServer } from "./server";

describe("server shutdown", () => {
  it("is idempotent for an owned HTTP server", async () => {
    const server = http.createServer((_request, response) => response.end());
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    await shutdownServer(server, 100);
    await shutdownServer(server, 100);
    expect(server.listening).toBe(false);
  });
});
