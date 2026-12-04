import { randomUUID, createHash } from "node:crypto";
import type { IcloudServiceName, WritePermissions } from "../config.js";
import { encryptSecret } from "../hosted/crypto.js";
import { generateBearerToken, hashToken } from "../hosted/token.js";
import type { StoredUser, UserStore } from "../hosted/types.js";
import { type SqlPool, type SqlClient, transaction } from "./db.js";
import { hashPassword, verifyPassword } from "./password.js";

export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    message = code,
    public details?: { statuses: ConnectionStatuses },
  ) {
    super(message);
  }
}
export type ServiceStatus = {
  state: "connected" | "error";
  checkedAt: string;
  code?: "AUTH_FAILED" | "NETWORK_ERROR" | "CONNECTION_ERROR";
  smtpState?: "connected" | "error";
  smtpCode?: "AUTH_FAILED" | "NETWORK_ERROR" | "CONNECTION_ERROR";
};
export type ConnectionStatuses = Partial<
  Record<IcloudServiceName, ServiceStatus>
>;
export interface ConnectionInput {
  email: string;
  mailEmail?: string;
  password: string;
  services: IcloudServiceName[];
  timezone: string;
}
export type ConnectionChecker = (
  input: ConnectionInput,
) => Promise<ConnectionStatuses>;
export const digest = (value: string): string =>
  createHash("sha256").update(value).digest("hex");
const dateString = (value: unknown): string =>
  new Date(value as string | Date).toISOString();
const publicUser = (row: Record<string, unknown>) => ({
  id: String(row.id),
  name: String(row.name),
  email: String(row.email),
  createdAt: dateString(row.created_at),
});
const audit = (
  client: Pick<SqlClient, "query">,
  userId: string,
  action: string,
) =>
  client.query("INSERT INTO audit_events(user_id, action) VALUES ($1, $2)", [
    userId,
    action,
  ]);

export class PortalModel {
  private checking = new Set<string>();
  constructor(
    public readonly pool: SqlPool,
    private key: CryptoKey,
    private check: ConnectionChecker,
    private invalidate: (id: string) => Promise<void>,
  ) {}

  async register(name: string, email: string, password: string) {
    const passwordHash = await hashPassword(password);
    const id = randomUUID();
    try {
      return await transaction(this.pool, async (client) => {
        const row = (
          await client.query(
            "INSERT INTO users(id, email, name, password_hash) VALUES ($1,$2,$3,$4) RETURNING *",
            [id, email, name, passwordHash],
          )
        ).rows[0]!;
        await audit(client, id, "account.created");
        return {
          user: publicUser(row),
          ...(await this.newSession(client, id)),
        };
      });
    } catch (error) {
      if ((error as { code?: string }).code === "23505")
        throw new ApiError(409, "EMAIL_EXISTS");
      throw error;
    }
  }

  async login(email: string, password: string) {
    const row = (
      await this.pool.query("SELECT * FROM users WHERE email=$1", [email])
    ).rows[0];
    // Use a real KDF on unknown accounts as well, avoiding a cheap account-existence oracle.
    const valid = row
      ? await verifyPassword(password, String(row.password_hash))
      : (await hashPassword(password), false);
    if (!row || !valid) throw new ApiError(401, "INVALID_LOGIN");
    return transaction(this.pool, async (client) => {
      await audit(client, String(row.id), "account.login");
      return {
        user: publicUser(row),
        ...(await this.newSession(client, String(row.id))),
      };
    });
  }

  private async newSession(client: SqlClient, userId: string) {
    const secret = generateBearerToken();
    const expiresAt = new Date(Date.now() + 7 * 24 * 3600_000);
    await client.query("DELETE FROM web_sessions WHERE expires_at <= now()");
    await client.query(
      "INSERT INTO web_sessions(id_hash,user_id,expires_at) VALUES($1,$2,$3)",
      [digest(secret), userId, expiresAt],
    );
    await client.query(
      "DELETE FROM web_sessions WHERE id_hash IN (SELECT id_hash FROM web_sessions WHERE user_id=$1 ORDER BY created_at DESC OFFSET 10)",
      [userId],
    );
    return { session: secret, expiresAt };
  }

  async session(secret: string) {
    if (!/^[A-Za-z0-9_-]{43}$/u.test(secret)) return null;
    const row = (
      await this.pool.query(
        "SELECT u.* FROM web_sessions s JOIN users u ON u.id=s.user_id WHERE s.id_hash=$1 AND s.expires_at > now()",
        [digest(secret)],
      )
    ).rows[0];
    return row ? publicUser(row) : null;
  }

  async logout(secret: string) {
    await this.pool.query("DELETE FROM web_sessions WHERE id_hash=$1", [
      digest(secret),
    ]);
  }
  async logoutOthers(userId: string, secret: string) {
    await this.pool.query(
      "DELETE FROM web_sessions WHERE user_id=$1 AND id_hash<>$2",
      [userId, digest(secret)],
    );
  }

  async dashboard(userId: string) {
    const [connectionResult, tokenResult, events] = await Promise.all([
      this.pool.query(
        "SELECT id,email,mail_email,services,permissions,statuses,timezone,created_at,updated_at FROM apple_connections WHERE user_id=$1",
        [userId],
      ),
      this.pool.query(
        "SELECT id,prefix,created_at,last_used_at FROM mcp_tokens WHERE user_id=$1 AND revoked_at IS NULL",
        [userId],
      ),
      this.pool.query(
        "SELECT action,created_at FROM audit_events WHERE user_id=$1 ORDER BY created_at DESC,id DESC LIMIT 8",
        [userId],
      ),
    ]);
    const row = connectionResult.rows[0],
      token = tokenResult.rows[0];
    return {
      connection: row
        ? {
            id: row.id,
            email: row.email,
            mailEmail: row.mail_email ?? row.email,
            services: row.services as IcloudServiceName[],
            permissions: row.permissions as WritePermissions,
            statuses: row.statuses as ConnectionStatuses,
            timezone: row.timezone,
            createdAt: dateString(row.created_at),
            updatedAt: dateString(row.updated_at),
          }
        : null,
      token: token
        ? {
            id: token.id,
            prefix: token.prefix,
            createdAt: dateString(token.created_at),
            lastUsedAt: token.last_used_at
              ? dateString(token.last_used_at)
              : null,
          }
        : null,
      events: events.rows.map((event) => ({
        action: String(event.action),
        date: dateString(event.created_at),
      })),
    };
  }

  async connect(userId: string, input: ConnectionInput) {
    if (this.checking.has(userId)) throw new ApiError(409, "CHECK_IN_PROGRESS");
    this.checking.add(userId);
    try {
      const statuses = await this.check(input);
      const services = input.services.filter(
        (service) => statuses[service]?.state === "connected",
      );
      if (!services.length)
        throw new ApiError(422, "APPLE_CONNECTION_FAILED", undefined, {
          statuses,
        });
      const permissions: WritePermissions = {
        readOnly: false,
        allowSend: false,
        allowMailWrite: false,
        allowCalendarWrite: false,
        allowContactsWrite: false,
        allowDelete: false,
        allowExpunge: false,
        allowCalendarDelete: false,
        allowContactsDelete: false,
        allowMailDelete: false,
      };
      await transaction(this.pool, async (client) => {
        await client.query("SELECT id FROM users WHERE id=$1 FOR UPDATE", [
          userId,
        ]);
        await client.query(
          `INSERT INTO apple_connections(id,user_id,email,encrypted_app_password,services,permissions,statuses,timezone,mail_email)
          VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)
          ON CONFLICT(user_id) DO UPDATE SET email=EXCLUDED.email,encrypted_app_password=EXCLUDED.encrypted_app_password,
          services=EXCLUDED.services,permissions=EXCLUDED.permissions,statuses=EXCLUDED.statuses,timezone=EXCLUDED.timezone,mail_email=EXCLUDED.mail_email,
          revision=apple_connections.revision+1,updated_at=now()`,
          [
            randomUUID(),
            userId,
            input.email,
            await encryptSecret(input.password, this.key),
            JSON.stringify(services),
            JSON.stringify(permissions),
            JSON.stringify(statuses),
            input.timezone,
            input.mailEmail ?? input.email,
          ],
        );
        await client.query(
          "UPDATE mcp_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
          [userId],
        );
        await audit(client, userId, "apple.connected");
      });
      await this.invalidate(userId);
      return this.dashboard(userId);
    } finally {
      this.checking.delete(userId);
    }
  }

  async permissions(
    userId: string,
    services: IcloudServiceName[],
    permissions: WritePermissions,
  ) {
    await transaction(this.pool, async (client) => {
      const row = (
        await client.query(
          "SELECT statuses FROM apple_connections WHERE user_id=$1 FOR UPDATE",
          [userId],
        )
      ).rows[0];
      if (!row) throw new ApiError(409, "CONNECT_APPLE_FIRST");
      const statuses = row.statuses as ConnectionStatuses;
      if (services.some((service) => statuses[service]?.state !== "connected"))
        throw new ApiError(400, "SERVICE_NOT_VERIFIED");
      if (
        services.includes("mail") &&
        permissions.allowSend &&
        statuses.mail?.smtpState === "error"
      )
        throw new ApiError(400, "SMTP_NOT_VERIFIED");
      // Disabled services cannot retain hidden write capabilities.
      if (!services.includes("calendar")) {
        permissions.allowCalendarWrite = false;
        permissions.allowCalendarDelete = false;
      }
      if (!services.includes("contacts")) {
        permissions.allowContactsWrite = false;
        permissions.allowContactsDelete = false;
      }
      if (!services.includes("mail")) {
        permissions.allowSend = false;
        permissions.allowMailWrite = false;
        permissions.allowMailDelete = false;
      }
      permissions.allowDelete = false;
      permissions.allowExpunge = false;
      await client.query(
        "UPDATE apple_connections SET services=$2,permissions=$3,revision=revision+1,updated_at=now() WHERE user_id=$1",
        [userId, JSON.stringify(services), JSON.stringify(permissions)],
      );
      await audit(client, userId, "permissions.updated");
    });
    await this.invalidate(userId);
    return this.dashboard(userId);
  }

  async disconnect(userId: string) {
    await transaction(this.pool, async (client) => {
      await client.query("DELETE FROM apple_connections WHERE user_id=$1", [
        userId,
      ]);
      await audit(client, userId, "apple.disconnected");
    });
    await this.invalidate(userId);
  }

  async issueToken(userId: string) {
    const secret = generateBearerToken();
    await transaction(this.pool, async (client) => {
      const connection = (
        await client.query(
          "SELECT id FROM apple_connections WHERE user_id=$1 FOR UPDATE",
          [userId],
        )
      ).rows[0];
      if (!connection) throw new ApiError(409, "CONNECT_APPLE_FIRST");
      await client.query(
        "UPDATE mcp_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
        [userId],
      );
      await client.query(
        "INSERT INTO mcp_tokens(id,user_id,connection_id,token_hash,prefix) VALUES($1,$2,$3,$4,$5)",
        [
          randomUUID(),
          userId,
          connection.id,
          await hashToken(secret),
          secret.slice(0, 8),
        ],
      );
      await audit(client, userId, "token.created");
    });
    await this.invalidate(userId);
    return { secret, ...(await this.dashboard(userId)) };
  }

  async revokeToken(userId: string) {
    await transaction(this.pool, async (client) => {
      await client.query(
        "UPDATE mcp_tokens SET revoked_at=now() WHERE user_id=$1 AND revoked_at IS NULL",
        [userId],
      );
      await audit(client, userId, "token.revoked");
    });
    await this.invalidate(userId);
  }

  async profile(userId: string, name: string) {
    const row = (
      await this.pool.query(
        "UPDATE users SET name=$2,updated_at=now() WHERE id=$1 RETURNING *",
        [userId, name],
      )
    ).rows[0]!;
    return publicUser(row);
  }

  async changePassword(userId: string, current: string, next: string) {
    const row = (
      await this.pool.query("SELECT password_hash FROM users WHERE id=$1", [
        userId,
      ])
    ).rows[0];
    if (!row || !(await verifyPassword(current, String(row.password_hash))))
      throw new ApiError(403, "WRONG_PASSWORD");
    const hash = await hashPassword(next);
    await transaction(this.pool, async (client) => {
      await client.query(
        "UPDATE users SET password_hash=$2,updated_at=now() WHERE id=$1",
        [userId, hash],
      );
      await client.query("DELETE FROM web_sessions WHERE user_id=$1", [userId]);
      await audit(client, userId, "password.changed");
    });
  }

  async deleteAccount(userId: string, password: string) {
    const row = (
      await this.pool.query("SELECT password_hash FROM users WHERE id=$1", [
        userId,
      ])
    ).rows[0];
    if (!row || !(await verifyPassword(password, String(row.password_hash))))
      throw new ApiError(403, "WRONG_PASSWORD");
    await this.pool.query("DELETE FROM users WHERE id=$1", [userId]);
    await this.invalidate(userId);
  }
}

export class PostgresUserStore implements UserStore {
  constructor(private pool: SqlPool) {}
  private async lookup(
    clause: string,
    value: string,
  ): Promise<StoredUser | null> {
    const row = (
      await this.pool.query(
        `SELECT c.*,t.token_hash,t.revoked_at,t.id AS token_id
      FROM mcp_tokens t JOIN apple_connections c ON c.id=t.connection_id
      WHERE ${clause} AND t.revoked_at IS NULL`,
        [value],
      )
    ).rows[0];
    if (!row) return null;
    await this.pool.query(
      "UPDATE mcp_tokens SET last_used_at=now() WHERE id=$1 AND (last_used_at IS NULL OR last_used_at < now()-interval '1 minute')",
      [row.token_id],
    );
    return {
      id: String(row.user_id),
      email: String(row.email),
      mailEmail: String(row.mail_email ?? row.email),
      tokenHash: String(row.token_hash),
      encryptedAppPassword: String(row.encrypted_app_password),
      services: row.services as IcloudServiceName[],
      permissions: row.permissions as WritePermissions,
      timezone: String(row.timezone),
      createdAt: new Date(row.created_at as Date).getTime(),
      updatedAt: new Date(row.updated_at as Date).getTime(),
      revokedAt: null,
    };
  }
  findByTokenHash(hash: string) {
    return this.lookup("t.token_hash=$1", hash);
  }
  get(id: string) {
    return this.lookup("t.user_id=$1", id);
  }
  list(): Promise<StoredUser[]> {
    throw new Error("Use indexed token lookup for PostgreSQL users.");
  }
  put(): Promise<void> {
    throw new Error("Manage PostgreSQL users through the dashboard.");
  }
  delete(): Promise<void> {
    throw new Error("Manage PostgreSQL users through the dashboard.");
  }
}
