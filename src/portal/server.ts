import { openPool, migrate } from "./db.js";
import { PortalModel, PostgresUserStore } from "./model.js";
import { checkAppleConnection } from "./apple.js";
import { createPortalHandler } from "./http.js";
import {
  closeUserSessions,
  defaultMaxBodyBytes,
  handleFetch,
  type HostedRuntime,
} from "../hosted/http.js";
import {
  importEncryptionKey,
  parseEncryptionKeyBytes,
} from "../hosted/crypto.js";
import { TokenRateLimiter } from "../hosted/rate-limit.js";
import { createApp } from "../server.js";
import { startNodeHttpServer } from "../hosted/node-http.js";
import { parsePort, readEnv } from "../config.js";
import { structuredLog } from "../hosted/log.js";

export async function startPortalServer(env: NodeJS.ProcessEnv): Promise<void> {
  const databaseUrl = readEnv(env, "DATABASE_URL");
  const rawKey = readEnv(env, "ICLOUD_MCP_ENCRYPTION_KEY");
  const publicUrl = new URL(
    readEnv(env, "PUBLIC_URL") ?? "http://localhost:8788",
  ).origin;
  if (!databaseUrl || !rawKey)
    throw new Error("DATABASE_URL and ICLOUD_MCP_ENCRYPTION_KEY are required.");
  if (env.NODE_ENV === "production" && !publicUrl.startsWith("https:"))
    throw new Error("PUBLIC_URL must use HTTPS in production.");
  const pool = openPool(databaseUrl);
  try {
    await migrate(pool);
  } catch {
    await pool.end();
    throw new Error(
      "PostgreSQL initialization failed. Check the database configuration.",
    );
  }
  const runtime: HostedRuntime = {
    store: new PostgresUserStore(pool),
    encryptionKey: await importEncryptionKey(rawKey),
    createApp: (config) => createApp({ config }),
    mailSupported: true,
    platform: "postgres",
    rateLimiter: new TokenRateLimiter(60, 60_000),
    maxBodyBytes: defaultMaxBodyBytes(),
    hostEnv: { ...env, ICLOUD_MCP_PUBLIC_URL: publicUrl },
  };
  const model = new PortalModel(
    pool,
    runtime.encryptionKey,
    checkAppleConnection,
    (userId) => closeUserSessions(runtime, userId),
  );
  const handler = createPortalHandler(
    model,
    {
      publicUrl,
      csrfKey: parseEncryptionKeyBytes(rawKey),
      googleSiteVerification: readEnv(env, "GOOGLE_SITE_VERIFICATION"),
      yandexVerification: readEnv(env, "YANDEX_SITE_VERIFICATION"),
    },
    (request, peer) => handleFetch(request, runtime, peer),
  );
  const server = await startNodeHttpServer(runtime, {
    bind: readEnv(env, "ICLOUD_MCP_BIND") ?? "127.0.0.1",
    port: parsePort(env.ICLOUD_MCP_PORT, 8788, "ICLOUD_MCP_PORT"),
    handler,
    trustProxy: env.TRUST_PROXY === "1",
  });
  structuredLog("portal_ready", { url: publicUrl });
  let stopping = false;
  const shutdown = () => {
    if (stopping) return;
    stopping = true;
    void server.close().finally(async () => {
      await pool.end();
      process.exit(0);
    });
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
}
