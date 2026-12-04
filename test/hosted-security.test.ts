import { afterEach, describe, expect, it, vi } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { buildConfig } from "../src/config.js";
import { createApp } from "../src/server.js";
import { createDavApp } from "../src/mcp/dav-app.js";
import { importEncryptionKey, encryptSecret } from "../src/hosted/crypto.js";
import { handleFetch, type HostedRuntime } from "../src/hosted/http.js";
import { MemoryUserStore } from "../src/hosted/memory-store.js";
import { addUser, permissionsFromFlags, revokeUser, rotateToken } from "../src/hosted/users.js";
import { TokenRateLimiter } from "../src/hosted/rate-limit.js";
import { generateBearerToken, extractBearerToken } from "../src/hosted/token.js";
import { structuredLog } from "../src/hosted/log.js";
import { SmtpMailer } from "../src/smtp.js";

const runtimes: HostedRuntime[] = [];
afterEach(async () => {
  for (const runtime of runtimes.splice(0)) {
    for (const session of [...(runtime.sessions?.values() ?? [])]) await session.app.server.close();
  }
  vi.restoreAllMocks();
});

async function fixture() {
  const store = new MemoryUserStore();
  const key = await importEncryptionKey("ab".repeat(32));
  const alice = await addUser(store, key, {
    id: "alice", email: "alice@icloud.com", appPassword: "dummy-alice-password", services: "calendar",
    permissions: { allowCalendarWrite: true },
  });
  const bob = await addUser(store, key, {
    id: "bob", email: "bob@icloud.com", appPassword: "dummy-bob-password", services: "contacts",
    permissions: { readOnly: true },
  });
  const runtime: HostedRuntime = {
    store, encryptionKey: key, createApp: (config) => createDavApp({ config }),
    mailSupported: false, platform: "test", rateLimiter: new TokenRateLimiter(1000, 60_000),
    maxBodyBytes: 262_144, sessions: new Map(),
  };
  runtimes.push(runtime);
  return { runtime, store, key, alice, bob };
}

const initialize = {
  jsonrpc: "2.0", id: 1, method: "initialize",
  params: { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "security-test", version: "1" } },
};

function request(runtime: HostedRuntime, token: string, payload: unknown, sessionId?: string, method = "POST") {
  return handleFetch(new Request("http://127.0.0.1/mcp", {
    method, headers: {
      authorization: `Bearer ${token}`, "content-type": "application/json", accept: "application/json, text/event-stream",
      ...(sessionId ? { "mcp-session-id": sessionId } : {}),
    }, ...(method === "POST" ? { body: JSON.stringify(payload) } : {}),
  }), runtime);
}

async function openSession(runtime: HostedRuntime, token: string) {
  const response = await request(runtime, token, initialize);
  expect(response.status).toBe(200);
  const id = response.headers.get("mcp-session-id");
  expect(id).toBeTruthy();
  await response.json();
  await request(runtime, token, { jsonrpc: "2.0", method: "notifications/initialized" }, id!);
  return id!;
}

describe("MCP session ownership and invalidation", () => {
  it("rejects another user's token for POST, GET and DELETE without closing the owner's session", async () => {
    const { runtime, alice, bob } = await fixture();
    const id = await openSession(runtime, alice.token);
    for (const method of ["POST", "GET", "DELETE"]) {
      const response = await request(runtime, bob.token, { jsonrpc: "2.0", id: 2, method: "tools/list" }, id, method);
      expect(response.status).toBe(404);
    }
    const response = await request(runtime, alice.token, { jsonrpc: "2.0", id: 3, method: "tools/list" }, id);
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.result.tools.some((tool: { name: string }) => tool.name === "create_event")).toBe(true);
  });

  it.each(["permissions", "services", "credentials"])("invalidates an open session after changing %s", async (change) => {
    const { runtime, store, key, alice } = await fixture();
    const id = await openSession(runtime, alice.token);
    const user = (await store.get("alice"))!;
    // Deliberately leave updatedAt unchanged: the actual configuration must be compared.
    if (change === "permissions") user.permissions = permissionsFromFlags({ readOnly: true });
    if (change === "services") user.services = ["contacts"];
    if (change === "credentials") user.encryptedAppPassword = await encryptSecret("replacement-password", key);
    await store.put(user);
    const response = await request(runtime, alice.token, {
      jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "create_event", arguments: {} },
    }, id);
    expect(response.status).toBe(404);
    expect(runtime.sessions?.has(id)).toBe(false);
    if (change === "permissions") {
      const nextId = await openSession(runtime, alice.token);
      const list = await request(runtime, alice.token, { jsonrpc: "2.0", id: 3, method: "tools/list" }, nextId);
      const body = await list.json();
      expect(body.result.tools.some((tool: { name: string }) => tool.name === "create_event")).toBe(false);
    }
  });

  it("rejects revoked tokens and cannot resume an old session with a rotated token", async () => {
    const { runtime, store, alice } = await fixture();
    const id = await openSession(runtime, alice.token);
    await revokeUser(store, "alice");
    expect((await request(runtime, alice.token, initialize, id)).status).toBe(401);
    const rotated = await rotateToken(store, "alice");
    expect((await request(runtime, alice.token, initialize, id)).status).toBe(401);
    expect((await request(runtime, rotated.token, initialize, id)).status).toBe(404);
    await openSession(runtime, rotated.token);
  });

  it("rejects unknown session IDs even on POST", async () => {
    const { runtime, alice } = await fixture();
    expect((await request(runtime, alice.token, initialize, "not-a-session")).status).toBe(404);
    expect(runtime.sessions?.size).toBe(0);
  });

  it("limits parallel session creation and releases capacity on DELETE", async () => {
    const { runtime, alice } = await fixture();
    runtime.maxSessionsPerUser = 1;
    const responses = await Promise.all(Array.from({ length: 8 }, () => request(runtime, alice.token, initialize)));
    expect(responses.filter((response) => response.status === 200)).toHaveLength(1);
    expect(responses.filter((response) => response.status === 429)).toHaveLength(7);
    expect(runtime.sessions?.size).toBe(1);
    expect(runtime.pendingSessions?.size).toBe(0);
    const id = responses.find((response) => response.status === 200)!.headers.get("mcp-session-id")!;
    expect((await request(runtime, alice.token, undefined, id, "DELETE")).status).toBe(200);
    expect(runtime.sessions?.size).toBe(0);
    await openSession(runtime, alice.token);
  });

  it("cleans up failed initialization and rejects GET without allocating a session", async () => {
    const { runtime, alice } = await fixture();
    const malformed = await request(runtime, alice.token, { jsonrpc: "2.0", id: 2, method: "tools/list" });
    expect(malformed.status).toBe(400);
    expect((await request(runtime, alice.token, undefined, undefined, "GET")).status).toBe(400);
    expect(runtime.sessions?.size).toBe(0);
    expect(runtime.pendingSessions?.size).toBe(0);
  });

  it("rate-limits unauthenticated attempts before scanning the user store", async () => {
    const { runtime, store } = await fixture();
    runtime.preAuthRateLimiter = new TokenRateLimiter(2, 60_000);
    const scan = vi.spyOn(store, "list");
    for (let i = 0; i < 2; i++) expect((await request(runtime, generateBearerToken(), initialize)).status).toBe(401);
    expect((await request(runtime, generateBearerToken(), initialize)).status).toBe(429);
    expect(scan).toHaveBeenCalledTimes(2);
  });

  it("rejects browser origins unless explicitly configured", async () => {
    const { runtime, alice } = await fixture();
    const response = await handleFetch(new Request("http://127.0.0.1/mcp", {
      method: "POST", headers: { authorization: `Bearer ${alice.token}`, origin: "https://attacker.invalid" }, body: "{}",
    }), runtime);
    expect(response.status).toBe(403);
  });
});

describe("secrets and resource limits", () => {
  it("redacts sensitive string fields, nested fields, and authorization values", () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => undefined);
    structuredLog("test", {
      password: "sensitive-a", token: "sensitive-b", nested: { encryptionKey: "sensitive-c" },
      error: "Authorization: Bearer sensitive-d", other: "Basic sensitive-e", userId: "alice",
    });
    const text = log.mock.calls[0]![0] as string;
    expect(text).not.toMatch(/sensitive-[abcde]/);
    expect(JSON.parse(text).userId).toBe("alice");
  });

  it("requires a single complete generated bearer token", () => {
    const token = generateBearerToken();
    expect(extractBearerToken(`Bearer ${token}`)).toBe(token);
    expect(extractBearerToken(`Bearer ${token} trailing`)).toBeNull();
    expect(extractBearerToken("Bearer short")).toBeNull();
  });

  it("bounds rate limiter memory without evicting active counters", () => {
    let now = 1_000;
    const limiter = new TokenRateLimiter(1, 100, () => now, 2);
    expect(limiter.allow("a")).toBe(true);
    expect(limiter.allow("b")).toBe(true);
    expect(limiter.allow("c")).toBe(false);
    expect(limiter.allow("a")).toBe(false);
    now += 101;
    expect(limiter.allow("c")).toBe(true);
  });

  it("rejects excessive tool input before invoking a mail sender", async () => {
    const send = vi.fn(async () => ({ messageId: "dummy" }));
    const app = createApp({
      config: buildConfig({ email: "dummy@icloud.com", appPassword: "dummy", services: ["mail"] }),
      mailSender: { send }, imapFactory: () => { throw new Error("No real IMAP connection allowed"); },
    });
    const client = new Client({ name: "test", version: "1" });
    const [left, right] = InMemoryTransport.createLinkedPair();
    await Promise.all([client.connect(left), app.server.connect(right)]);
    try {
      const result = await client.callTool({ name: "send_email", arguments: {
        to: Array.from({ length: 2_001 }, () => "dummy@example.invalid"), subject: "test", text: "test",
      } });
      expect(result.isError).toBe(true);
      expect(send).not.toHaveBeenCalled();
    } finally { await client.close(); }
  });

  it("blocks server file attachments before accessing a path or sending mail", async () => {
    const send = vi.fn(async () => ({ messageId: "dummy" }));
    const smtp = new SmtpMailer(buildConfig({
      email: "dummy@icloud.com", appPassword: "dummy", allowFileAttachments: false,
    }), { send });
    await expect(smtp.send({ to: "dummy@example.invalid", subject: "test", text: "test", attachmentPaths: ["/server/secret"] }))
      .rejects.toThrow(/only available in local/);
    expect(send).not.toHaveBeenCalled();
  });
});
