import { PGlite } from "@electric-sql/pglite";
import { mkdtemp, mkdir, writeFile, unlink, rmdir } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { migrate, type SqlPool, type SqlResult } from "../src/portal/db.js";
import { PortalModel, PostgresUserStore } from "../src/portal/model.js";
import { createPortalHandler } from "../src/portal/http.js";
import { importEncryptionKey, decryptSecret } from "../src/hosted/crypto.js";
import { findUserByToken } from "../src/hosted/auth.js";
import {
  handleFetch,
  closeUserSessions,
  type HostedRuntime,
} from "../src/hosted/http.js";
import { TokenRateLimiter } from "../src/hosted/rate-limit.js";
import { createApp } from "../src/server.js";
import { canDelete, type WritePermissions } from "../src/config.js";

// Execute the production migrations and queries in PostgreSQL/WASM. Advisory
// locking is a server-only concurrency primitive; the fixture has one connection.
const database = new PGlite();
const query = async (sql: string, values?: unknown[]): Promise<SqlResult> => {
  if (sql.includes("pg_advisory_xact_lock")) return { rows: [] };
  if (!values && sql.includes("CREATE TABLE IF NOT EXISTS users")) {
    await database.exec(sql);
    return { rows: [] };
  }
  const result = await database.query<Record<string, unknown>>(sql, values);
  return { rows: result.rows, rowCount: result.affectedRows };
};
const pool: SqlPool = {
  query,
  connect: async () => ({ query, release() {} }),
  end: async () => database.close(),
};
const keyHex = "1a".repeat(32);
const password = "a-long-unique-password";
const applePassword = "abcd-efgh-ijkl-mnop";
const origin = "https://hub.example";
const invalidate = vi.fn(async (_id: string) => {});
let handler: ReturnType<typeof createPortalHandler>;
let model: PortalModel;
type Session = { cookie: string; csrf: string; id: string };
let alice: Session, bob: Session;

async function call(
  route: string,
  method = "GET",
  body?: unknown,
  session?: Session,
  extra?: Record<string, string>,
) {
  const headers: Record<string, string> = { origin, ...extra };
  if (body !== undefined) headers["content-type"] = "application/json";
  if (session) {
    headers.cookie = session.cookie;
    headers["x-csrf-token"] = session.csrf;
  }
  // Extra headers override the fixture defaults, including CSRF and Origin.
  Object.assign(headers, extra);
  return handler(
    new Request(`${origin}${route}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
    "test-peer",
  );
}
async function register(email: string): Promise<Session> {
  const response = await call("/api/auth/register", "POST", {
    email,
    name: email.split("@")[0],
    password,
  });
  expect(response.status).toBe(201);
  expect(response.headers.get("set-cookie")).toContain(
    "HttpOnly; SameSite=Lax",
  );
  expect(response.headers.get("set-cookie")).toContain("; Secure");
  const data = (await response.json()) as {
    csrf: string;
    user: { id: string };
  };
  return {
    cookie: response.headers.get("set-cookie")!.split(";")[0]!,
    csrf: data.csrf,
    id: data.user.id,
  };
}
const connection = {
  email: "apple@example.com",
  mailEmail: "mailbox@icloud.com",
  password: applePassword,
  services: ["calendar", "contacts", "mail"],
  timezone: "Europe/Moscow",
};
const permissions = {
  allowSend: false,
  allowMailWrite: false,
  allowCalendarWrite: true,
  allowContactsWrite: false,
  allowCalendarDelete: true,
  allowContactsDelete: false,
  allowMailDelete: false,
};

describe("PostgreSQL dashboard and HTTP security", () => {
  beforeAll(async () => {
    await migrate(pool);
    await migrate(pool); // Startup migration is idempotent.
    model = new PortalModel(
      pool,
      await importEncryptionKey(keyHex),
      async (input) =>
        Object.fromEntries(
          input.services.map((service) => [
            service,
            {
              state: service === "mail" ? "error" : "connected",
              checkedAt: new Date().toISOString(),
            },
          ]),
        ),
      invalidate,
    );
    handler = createPortalHandler(
      model,
      { publicUrl: origin, csrfKey: Buffer.from(keyHex, "hex") },
      async () => new Response("mcp forwarded", { status: 401 }),
    );
    alice = await register("alice@example.com");
    bob = await register("bob@example.com");
  }, 30_000);
  afterAll(async () => pool.end());

  it("stores salted password/session hashes and authenticates only valid sessions", async () => {
    const row = (
      await pool.query("SELECT password_hash FROM users WHERE id=$1", [
        alice.id,
      ])
    ).rows[0]!;
    expect(row.password_hash).toMatch(/^scrypt-v1\$/);
    expect(row.password_hash).not.toContain(password);
    const sessions = (await pool.query("SELECT id_hash FROM web_sessions"))
      .rows;
    expect(sessions).toHaveLength(2);
    expect(JSON.stringify(sessions)).not.toContain(alice.cookie.split("=")[1]);
    expect((await call("/api/me")).status).toBe(401);
    expect(
      (
        await call("/api/me", "GET", undefined, {
          ...alice,
          cookie: "__Host-hub_session=invalid",
        })
      ).status,
    ).toBe(401);
    expect((await call("/api/me", "GET", undefined, alice)).status).toBe(200);
  });

  it("rejects duplicate email, bad credentials, weak passwords and cross-site requests", async () => {
    expect(
      (
        await call("/api/auth/register", "POST", {
          name: "Alice",
          email: "alice@example.com",
          password,
        })
      ).status,
    ).toBe(409);
    expect(
      (
        await call("/api/auth/login", "POST", {
          email: "alice@example.com",
          password: "invalid-long-password",
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await call("/api/auth/register", "POST", {
          name: "Weak",
          email: "weak@example.com",
          password: "short",
        })
      ).status,
    ).toBe(400);
    expect(
      (
        await call(
          "/api/auth/login",
          "POST",
          { email: "alice@example.com", password },
          undefined,
          { origin: "https://evil.example" },
        )
      ).status,
    ).toBe(403);
    expect(
      (
        await call("/api/account", "PATCH", { name: "Attacker" }, alice, {
          "x-csrf-token": "bad",
        })
      ).status,
    ).toBe(403);
    expect(
      (
        await call("/api/account", "PATCH", { name: "Attacker" }, alice, {
          origin: "https://evil.example",
        })
      ).status,
    ).toBe(403);
  }, 15_000);

  it("verifies services before saving and never returns Apple secrets", async () => {
    expect((await call("/api/tokens", "POST", undefined, alice)).status).toBe(
      409,
    );
    const response = await call(
      "/api/apple/connect",
      "POST",
      connection,
      alice,
    );
    expect(response.status).toBe(200);
    const text = await response.text();
    expect(text).not.toContain(applePassword);
    expect(text).not.toContain("encrypted_app_password");
    const data = JSON.parse(text);
    expect(data.connection.services).toEqual(["calendar", "contacts"]);
    expect(data.connection.mailEmail).toBe("mailbox@icloud.com");
    expect(data.connection.statuses.mail.state).toBe("error");
    expect(data.connection.permissions.allowCalendarWrite).toBe(false);
    const stored = (
      await pool.query(
        "SELECT encrypted_app_password FROM apple_connections WHERE user_id=$1",
        [alice.id],
      )
    ).rows[0]!;
    expect(stored.encrypted_app_password).not.toContain(applePassword);
    expect(
      await decryptSecret(
        String(stored.encrypted_app_password),
        await importEncryptionKey(keyHex),
      ),
    ).toBe(applePassword);
    const failed = await call(
      "/api/apple/connect",
      "POST",
      { ...connection, services: ["mail"] },
      alice,
    );
    expect(failed.status).toBe(422);
    expect((await failed.json()).error.details.statuses.mail.state).toBe(
      "error",
    );
    expect((await model.dashboard(alice.id)).connection?.services).toEqual([
      "calendar",
      "contacts",
    ]);
  });

  it("isolates users and enforces verified services and independent delete permissions", async () => {
    const response = await call("/api/me", "GET", undefined, bob);
    expect((await response.json()).connection).toBeNull();
    expect(
      (
        await call(
          "/api/apple/permissions",
          "PUT",
          { services: ["mail"], permissions },
          alice,
        )
      ).status,
    ).toBe(400);
    expect(
      (
        await call(
          "/api/apple/permissions",
          "PUT",
          { services: ["calendar", "contacts"], permissions, userId: bob.id },
          alice,
        )
      ).status,
    ).toBe(400);
    const saved = await call(
      "/api/apple/permissions",
      "PUT",
      { services: ["calendar", "contacts"], permissions },
      alice,
    );
    const values = (await saved.json()).connection
      .permissions as WritePermissions;
    expect(canDelete(values, "calendar")).toBe(true);
    expect(canDelete(values, "contacts")).toBe(false);
    expect(canDelete(values, "mail")).toBe(false);
    expect((await model.dashboard(bob.id)).connection).toBeNull();
  });

  it("issues one-time tokens, authenticates by indexed hash and immediately revokes rotated tokens", async () => {
    const store = new PostgresUserStore(pool);
    const response = await call("/api/tokens", "POST", undefined, alice);
    expect(response.status).toBe(201);
    const first = (await response.json()).secret as string;
    expect(first).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect((await findUserByToken(store, first))?.id).toBe(alice.id);
    expect((await findUserByToken(store, first))?.mailEmail).toBe(
      "mailbox@icloud.com",
    );
    const metadata = JSON.stringify(await model.dashboard(alice.id));
    expect(metadata).not.toContain(first);
    expect(
      JSON.stringify((await pool.query("SELECT * FROM mcp_tokens")).rows),
    ).not.toContain(first);
    const second = (
      await (await call("/api/tokens", "POST", undefined, alice)).json()
    ).secret as string;
    expect(await findUserByToken(store, first)).toBeNull();
    expect((await findUserByToken(store, second))?.id).toBe(alice.id);
    expect(await findUserByToken(store, "invalid")).toBeNull();
    expect(
      (await call("/api/tokens/current", "DELETE", undefined, bob)).status,
    ).toBe(200);
    expect((await findUserByToken(store, second))?.id).toBe(alice.id);
    await call("/api/tokens/current", "DELETE", undefined, alice);
    expect(await findUserByToken(store, second)).toBeNull();
    expect(invalidate).toHaveBeenCalledWith(alice.id);
  });

  it("uses PostgreSQL-issued tokens through MCP and invalidates sessions after permission changes", async () => {
    const runtime: HostedRuntime = {
      store: new PostgresUserStore(pool),
      encryptionKey: await importEncryptionKey(keyHex),
      createApp: (config) => createApp({ config }),
      mailSupported: true,
      platform: "test",
      rateLimiter: new TokenRateLimiter(60, 60_000),
      maxBodyBytes: 262_144,
    };
    const token = (await model.issueToken(alice.id)).secret;
    const rpc = (method: string, params: unknown = {}, session?: string) =>
      handleFetch(
        new Request(`${origin}/mcp`, {
          method: "POST",
          headers: {
            authorization: `Bearer ${token}`,
            "content-type": "application/json",
            accept: "application/json, text/event-stream",
            ...(session
              ? {
                  "mcp-session-id": session,
                  "mcp-protocol-version": "2025-03-26",
                }
              : {}),
          },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
        }),
        runtime,
      );
    try {
      const initialized = await rpc("initialize", {
        protocolVersion: "2025-03-26",
        capabilities: {},
        clientInfo: { name: "portal-test", version: "1" },
      });
      expect(initialized.status).toBe(200);
      const session = initialized.headers.get("mcp-session-id")!;
      expect(session).toBeTruthy();
      const tools = await rpc("tools/list", {}, session);
      expect(tools.status).toBe(200);
      const names = (await tools.json()).result.tools.map(
        (tool: { name: string }) => tool.name,
      ) as string[];
      expect(names).toEqual(
        expect.arrayContaining([
          "list_calendars",
          "list_contacts",
          "create_event",
          "delete_event",
        ]),
      );
      for (const forbidden of [
        "create_contact",
        "delete_contact",
        "send_email",
        "trash_message",
      ])
        expect(names).not.toContain(forbidden);
      await model.permissions(alice.id, ["calendar"], {
        ...permissions,
        readOnly: false,
        allowCalendarWrite: false,
        allowCalendarDelete: false,
        allowDelete: false,
        allowExpunge: false,
      });
      expect((await rpc("tools/list", {}, session)).status).toBe(404);
      await model.issueToken(alice.id);
      expect((await rpc("tools/list", {}, session)).status).toBe(401);
    } finally {
      await closeUserSessions(runtime, alice.id);
    }
  });

  it("allows verified IMAP while preventing unverified SMTP sending", async () => {
    const mailModel = new PortalModel(
      pool,
      await importEncryptionKey(keyHex),
      async () => ({
        mail: {
          state: "connected",
          smtpState: "error",
          smtpCode: "NETWORK_ERROR",
          checkedAt: new Date().toISOString(),
        },
      }),
      invalidate,
    );
    await mailModel.connect(bob.id, { ...connection, services: ["mail"] });
    const attempted = await call(
      "/api/apple/permissions",
      "PUT",
      { services: ["mail"], permissions: { ...permissions, allowSend: true } },
      bob,
    );
    expect(attempted.status).toBe(400);
    expect((await attempted.json()).error.code).toBe("SMTP_NOT_VERIFIED");
    const allowed = await call(
      "/api/apple/permissions",
      "PUT",
      {
        services: ["mail"],
        permissions: { ...permissions, allowSend: false, allowMailWrite: true },
      },
      bob,
    );
    expect(allowed.status).toBe(200);
    expect((await allowed.json()).connection.permissions.allowMailWrite).toBe(
      true,
    );
  });

  it("cascades disconnect and account deletion without exposing another user's data", async () => {
    await call("/api/tokens", "POST", undefined, alice);
    await call("/api/apple", "DELETE", undefined, alice);
    expect(
      (
        await pool.query("SELECT id FROM mcp_tokens WHERE user_id=$1", [
          alice.id,
        ])
      ).rows,
    ).toHaveLength(0);
    expect((await model.dashboard(alice.id)).connection).toBeNull();
    expect(
      (
        await call(
          "/api/account",
          "DELETE",
          { password: "wrong-password" },
          bob,
        )
      ).status,
    ).toBe(403);
    expect(
      (await call("/api/account", "DELETE", { password }, bob)).status,
    ).toBe(200);
    expect(await model.session(bob.cookie.split("=")[1]!)).toBeNull();
    expect((await model.session(alice.cookie.split("=")[1]!))?.id).toBe(
      alice.id,
    );
  }, 15_000);

  it("changes passwords and invalidates all existing browser sessions", async () => {
    const nextPassword = "a-different-long-password";
    expect(
      (
        await call(
          "/api/account/password",
          "PUT",
          { currentPassword: password, newPassword: nextPassword },
          alice,
        )
      ).status,
    ).toBe(200);
    expect((await call("/api/me", "GET", undefined, alice)).status).toBe(401);
    expect(
      (
        await call("/api/auth/login", "POST", {
          email: "alice@example.com",
          password,
        })
      ).status,
    ).toBe(401);
    expect(
      (
        await call("/api/auth/login", "POST", {
          email: "alice@example.com",
          password: nextPassword,
        })
      ).status,
    ).toBe(200);
  }, 15_000);

  it("serves the public Alice guide without login while keeping API authentication required", async () => {
    const directory = await mkdtemp(
      path.join(os.tmpdir(), "hub-public-guide-"),
    );
    await mkdir(path.join(directory, "pages"));
    const index = path.join(directory, "pages", "help-alice.html");
    await writeFile(
      index,
      '<!doctype html><html><head><title>Hub guide</title><link rel="canonical" href="https://hub-public-origin.invalid/help/alice"></head><body><h1>Hub guide</h1></body></html>',
    );
    const shell = path.join(directory, "index.html");
    await writeFile(
      shell,
      "<!doctype html><html><head><title>Hub</title></head><body><div id='root'></div></body></html>",
    );
    const publicHandler = createPortalHandler(
      model,
      {
        publicUrl: origin,
        csrfKey: Buffer.from(keyHex, "hex"),
        staticDirectory: directory,
        googleSiteVerification: "google-proof",
        yandexVerification: "yandex-proof",
      },
      async () => new Response("mcp"),
    );
    try {
      const page = await publicHandler(
        new Request(`${origin}/help/alice`),
        "test-peer",
      );
      expect(page.status).toBe(200);
      expect(page.headers.get("content-type")).toContain("text/html");
      expect(page.headers.get("x-robots-tag")).toBe("index, follow");
      const html = await page.text();
      expect(html).toContain("<h1>Hub guide</h1>");
      expect(html).toContain(`${origin}/help/alice`);
      expect(html).not.toContain("hub-public-origin.invalid");
      expect(html).toContain(
        'name="google-site-verification" content="google-proof"',
      );
      expect(html).toContain(
        'name="yandex-verification" content="yandex-proof"',
      );
      const login = await publicHandler(
        new Request(`${origin}/login`),
        "test-peer",
      );
      expect(login.headers.get("x-robots-tag")).toBe("noindex, nofollow");
      const loginHtml = await login.text();
      expect(loginHtml).toContain('name="robots" content="noindex, nofollow"');
      expect(loginHtml).not.toContain("google-proof");
      const head = await publicHandler(
        new Request(`${origin}/help/alice`, { method: "HEAD" }),
        "test-peer",
      );
      expect(head.status).toBe(200);
      expect(await head.text()).toBe("");
      expect(
        (await publicHandler(new Request(`${origin}/api/me`), "test-peer"))
          .status,
      ).toBe(401);
      expect(
        (
          await publicHandler(
            new Request(`${origin}/help/../../.env`),
            "test-peer",
          )
        ).status,
      ).toBe(404);
    } finally {
      await unlink(index);
      await unlink(shell);
      await rmdir(path.join(directory, "pages"));
      await rmdir(directory);
    }
  });

  it("checks database health, forwards MCP and prevents arbitrary static file reads", async () => {
    expect((await call("/healthz")).status).toBe(200);
    expect(await (await call("/mcp")).text()).toBe("mcp forwarded");
    expect((await call("/.env")).status).toBe(404);
    expect((await call("/assets/..%2f..%2f.env")).status).toBe(404);
    expect((await call("/package.json")).status).toBe(404);
  });

  it("publishes only public pages in sitemap and keeps API/MCP out of search", async () => {
    const sitemap = await call("/sitemap.xml");
    expect(sitemap.headers.get("content-type")).toContain("application/xml");
    const xml = await sitemap.text();
    for (const route of ["/", "/help/alice", "/en/", "/en/help/alice"])
      expect(xml).toContain(`<loc>${origin}${route}</loc>`);
    for (const route of ["/login", "/register", "/agent", "/api", "/mcp"])
      expect(xml).not.toContain(`<loc>${origin}${route}`);
    expect(await (await call("/robots.txt")).text()).toContain(
      `Sitemap: ${origin}/sitemap.xml`,
    );
    expect((await call("/robots.txt", "HEAD")).status).toBe(200);
    expect(await (await call("/sitemap.xml", "HEAD")).text()).toBe("");
    expect((await call("/api/me")).headers.get("x-robots-tag")).toBe(
      "noindex, nofollow",
    );
    expect((await call("/mcp")).headers.get("x-robots-tag")).toBe(
      "noindex, nofollow",
    );
    const redirect = await call("/en?example=1");
    expect(redirect.status).toBe(308);
    expect(redirect.headers.get("location")).toBe(`${origin}/en/?example=1`);
  });
});
