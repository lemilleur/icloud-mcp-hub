import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js";
import { buildConfig, PACKAGE_NAME, type IcloudConfig } from "../config.js";
import { decryptSecret } from "./crypto.js";
import type { IcloudApp } from "../mcp/app-types.js";
import { authenticateRequest } from "./auth.js";
import { hashToken } from "./token.js";
import { structuredLog } from "./log.js";
import { TokenRateLimiter } from "./rate-limit.js";
import { enabledServices } from "./users.js";
import type { StoredUser, UserStore } from "./types.js";

const DEFAULT_MAX_BODY = 262_144;
const SESSION_TTL_MS = 30 * 60 * 1000;
const MAX_SESSIONS = 128;
const MAX_USER_SESSIONS = 4;

export interface HostedSession {
  id: string;
  userId: string;
  userStateHash: string;
  transport: WebStandardStreamableHTTPServerTransport;
  app: IcloudApp;
  lastUsed: number;
}

export interface HostedRuntime {
  store: UserStore;
  encryptionKey: CryptoKey;
  createApp: (config: IcloudConfig) => IcloudApp;
  mailSupported: boolean;
  platform: string;
  rateLimiter: TokenRateLimiter;
  preAuthRateLimiter?: TokenRateLimiter;
  maxBodyBytes: number;
  hostEnv?: NodeJS.ProcessEnv;
  sessions?: Map<string, HostedSession>;
  pendingSessions?: Map<string, number>;
  maxSessions?: number;
  maxSessionsPerUser?: number;
}

export function defaultMaxBodyBytes(): number {
  return DEFAULT_MAX_BODY;
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

function requestPath(request: Request): string {
  try {
    return new URL(request.url).pathname;
  } catch {
    return "/";
  }
}

export async function handleFetch(request: Request, runtime: HostedRuntime, clientAddress = "unknown"): Promise<Response> {
  const path = requestPath(request);
  if (path === "/healthz" && request.method === "GET") {
    return jsonResponse(200, {
      ok: true,
      name: PACKAGE_NAME,
      platform: runtime.platform,
      mail: runtime.mailSupported,
      calendar: true,
      contacts: true,
    });
  }

  if (path !== "/mcp") {
    return jsonResponse(404, { error: "Not found." });
  }

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 405, headers: { allow: "GET, POST, DELETE" } });
  }

  if (!["GET", "POST", "DELETE"].includes(request.method)) {
    return jsonResponse(405, { error: "Method not allowed." });
  }

  // Do not trust forwarding headers supplied by an arbitrary client. Node passes the socket peer.
  runtime.preAuthRateLimiter ??= new TokenRateLimiter(300, 60_000);
  if (!runtime.preAuthRateLimiter.allow(clientAddress)) {
    return jsonResponse(429, { error: "Too many requests." });
  }
  const origin = request.headers.get("origin");
  if (origin && origin !== runtime.hostEnv?.ICLOUD_MCP_PUBLIC_URL) {
    return jsonResponse(403, { error: "Browser origin is not allowed." });
  }

  const lengthHeader = request.headers.get("content-length");
  if (lengthHeader) {
    const length = Number.parseInt(lengthHeader, 10);
    if (Number.isFinite(length) && length > runtime.maxBodyBytes) {
      return jsonResponse(413, { error: "Request body too large." });
    }
  }

  const auth = await authenticateRequest(request, runtime.store);
  if (!auth.ok) {
    structuredLog("auth_failed", { status: auth.status, platform: runtime.platform });
    return jsonResponse(auth.status, { error: auth.error });
  }

  if (!runtime.rateLimiter.allow(auth.user.id)) {
    structuredLog("rate_limited", { userId: auth.user.id, platform: runtime.platform });
    return jsonResponse(429, { error: "Rate limit exceeded." });
  }

  try {
    return await handleMcp(request, runtime, auth.user);
  } catch {
    // Arbitrary upstream error messages can contain credentials or private content.
    structuredLog("mcp_error", { userId: auth.user.id, platform: runtime.platform });
    return jsonResponse(500, { error: "Internal error." });
  }
}

async function handleMcp(
  request: Request,
  runtime: HostedRuntime,
  user: StoredUser,
): Promise<Response> {
  const sessions = runtime.sessions ?? new Map<string, HostedSession>();
  runtime.sessions = sessions;
  await pruneHostedSessions(runtime);
  const userStateHash = await hashToken(JSON.stringify([
    user.id, user.email, user.mailEmail, user.tokenHash, user.encryptedAppPassword,
    user.services, user.timezone, user.permissions, user.updatedAt, user.revokedAt,
  ]));
  // Changing permissions, credentials or token invalidates all previous sessions for this owner.
  for (const session of [...sessions.values()]) {
    if (session.userId === user.id && session.userStateHash !== userStateHash) {
      await closeSession(sessions, session);
    }
  }

  const existingId = request.headers.get("mcp-session-id");
  if (existingId) {
    const existing = sessions.get(existingId);
    if (existing && existing.userId === user.id && existing.userStateHash === userStateHash) {
      existing.lastUsed = Date.now();
      return existing.transport.handleRequest(request);
    }
    return jsonResponse(404, { error: "Unknown MCP session." });
  }
  if (request.method !== "POST") {
    return jsonResponse(400, { error: "An initialized MCP session is required." });
  }

  const pending = runtime.pendingSessions ??= new Map<string, number>();
  const totalPending = [...pending.values()].reduce((total, count) => total + count, 0);
  const userPending = pending.get(user.id) ?? 0;
  const userSessions = [...sessions.values()].filter((session) => session.userId === user.id).length;
  if (sessions.size + totalPending >= (runtime.maxSessions ?? MAX_SESSIONS) ||
      userSessions + userPending >= (runtime.maxSessionsPerUser ?? MAX_USER_SESSIONS)) {
    return jsonResponse(429, { error: "Too many active MCP sessions." });
  }
  // Reserve before any await, so parallel initialize requests cannot exceed the caps.
  pending.set(user.id, userPending + 1);
  try {
    return await createMcpSession(request, runtime, user, userStateHash, sessions);
  } finally {
    const remaining = (pending.get(user.id) ?? 1) - 1;
    if (remaining === 0) pending.delete(user.id);
    else pending.set(user.id, remaining);
  }
}

async function createMcpSession(
  request: Request, runtime: HostedRuntime, user: StoredUser, userStateHash: string,
  sessions: Map<string, HostedSession>,
): Promise<Response> {

  const appPassword = await decryptSecret(user.encryptedAppPassword, runtime.encryptionKey);
  const services = enabledServices(user, runtime.mailSupported);
  if (services.length === 0) {
    return jsonResponse(503, {
      error:
        "This host cannot serve mail (IMAP/SMTP need a Node TCP stack). Calendar and contacts work on Cloudflare Workers — add those services for this user, or run Docker/Vercel/Node for mail.",
    });
  }

  const config = buildConfig({
    email: user.email,
    mailEmail: user.mailEmail,
    appPassword,
    services,
    timezone: user.timezone,
    permissions: user.permissions,
    allowFileAttachments: false,
    env: runtime.hostEnv,
  });
  const app = runtime.createApp(config);

  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: () => crypto.randomUUID(),
    enableJsonResponse: true,
    maxRequestBodySize: runtime.maxBodyBytes,
    onsessioninitialized: (sessionId) => {
      sessions.set(sessionId, { id: sessionId, userId: user.id, userStateHash, transport, app, lastUsed: Date.now() });
    },
    onsessionclosed: (sessionId) => {
      const session = sessions.get(sessionId);
      sessions.delete(sessionId);
      void session?.app.session?.close();
    },
  });
  try {
    await app.server.connect(transport);
    return await transport.handleRequest(request);
  } finally {
    // Malformed and non-initialize requests must not leak an app/transport.
    if (![...sessions.values()].some((session) => session.transport === transport)) {
      await Promise.allSettled([app.session?.close(), app.server.close()]);
    }
  }
}

async function closeSession(sessions: Map<string, HostedSession>, session: HostedSession): Promise<void> {
  sessions.delete(session.id);
  await Promise.allSettled([session.app.session?.close(), session.app.server.close()]);
}

export async function closeUserSessions(runtime: HostedRuntime, userId: string): Promise<void> {
  if (!runtime.sessions) return;
  for (const session of [...runtime.sessions.values()]) {
    if (session.userId === userId) await closeSession(runtime.sessions, session);
  }
}

export async function pruneHostedSessions(runtime: HostedRuntime): Promise<void> {
  const sessions = runtime.sessions;
  if (!sessions) return;
  const cutoff = Date.now() - SESSION_TTL_MS;
  for (const session of [...sessions.values()]) {
    if (session.lastUsed < cutoff) {
      await closeSession(sessions, session);
    }
  }
}
