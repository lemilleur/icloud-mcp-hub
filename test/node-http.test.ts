import { describe, expect, it } from "vitest";
import { startNodeHttpServer } from "../src/hosted/node-http.js";
import { importEncryptionKey } from "../src/hosted/crypto.js";
import { MemoryUserStore } from "../src/hosted/memory-store.js";
import { addUser } from "../src/hosted/users.js";
import { TokenRateLimiter } from "../src/hosted/rate-limit.js";
import type { HostedRuntime } from "../src/hosted/http.js";
import { createDavApp } from "../src/mcp/dav-app.js";

describe("real Node HTTP adapter", () => {
  it("serves health, initializes MCP, streams SSE headers and enforces actual body size", async () => {
    const store = new MemoryUserStore();
    const encryptionKey = await importEncryptionKey("ab".repeat(32));
    const { token } = await addUser(store, encryptionKey, {
      id: "http", email: "dummy@icloud.com", appPassword: "dummy-password", services: "calendar",
    });
    const runtime: HostedRuntime = {
      store, encryptionKey, createApp: (config) => createDavApp({ config }), mailSupported: false,
      platform: "test", rateLimiter: new TokenRateLimiter(100, 60_000), maxBodyBytes: 1024,
    };
    const server = await startNodeHttpServer(runtime, { bind: "127.0.0.1", port: 0 });
    try {
      const health = await fetch(`${server.url}/healthz`);
      expect((await health.json()).name).toBe("icloud-mcp-hub");
      const unauthorized = await fetch(`${server.url}/mcp`, { method: "POST", body: "{}" });
      expect(unauthorized.status).toBe(401);
      const headers = { authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream" };
      const initialized = await fetch(`${server.url}/mcp`, {
        method: "POST", headers, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: {
          protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "http-test", version: "1" },
        } }),
      });
      expect(initialized.status).toBe(200);
      const sessionId = initialized.headers.get("mcp-session-id")!;
      await initialized.json();
      const list = await fetch(`${server.url}/mcp`, {
        method: "POST", headers: { ...headers, "mcp-session-id": sessionId },
        body: JSON.stringify({ jsonrpc: "2.0", id: 2, method: "tools/list" }),
      });
      expect((await list.json()).result.tools.some((tool: { name: string }) => tool.name === "list_calendars")).toBe(true);
      const sse = await fetch(`${server.url}/mcp`, {
        headers: { authorization: `Bearer ${token}`, accept: "text/event-stream", "mcp-session-id": sessionId },
        signal: AbortSignal.timeout(1_000),
      });
      expect(sse.status).toBe(200);
      expect(sse.headers.get("content-type")).toContain("text/event-stream");
      await sse.body?.cancel();
      const oversized = await fetch(`${server.url}/mcp`, { method: "POST", headers, body: "x".repeat(2048) });
      expect(oversized.status).toBe(413);
      await oversized.json();
    } finally { await server.close(); }
  });
});
