import { readFile } from "node:fs/promises";
import pg from "pg";

export interface SqlResult {
  rows: Record<string, unknown>[];
  rowCount?: number | null;
}
export interface SqlClient {
  query(text: string, values?: unknown[]): Promise<SqlResult>;
  release(): void;
}
export interface SqlPool {
  query(text: string, values?: unknown[]): Promise<SqlResult>;
  connect(): Promise<SqlClient>;
  end(): Promise<void>;
}

export function openPool(url: string): SqlPool {
  return new pg.Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    statement_timeout: 15_000,
  });
}

export async function transaction<T>(
  pool: SqlPool,
  action: (client: SqlClient) => Promise<T>,
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function migrate(pool: SqlPool): Promise<void> {
  const migrations = ["001_portal.sql", "002_mail_email.sql"];
  await transaction(pool, async (client) => {
    await client.query("SELECT pg_advisory_xact_lock(918247301)");
    await client.query(
      "CREATE TABLE IF NOT EXISTS schema_migrations (version integer PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())",
    );
    for (const [index, file] of migrations.entries()) {
      const version = index + 1;
      const applied = await client.query(
        "SELECT version FROM schema_migrations WHERE version=$1",
        [version],
      );
      if (applied.rows.length) continue;
      const sql = await readFile(
        new URL(`../../migrations/${file}`, import.meta.url),
        "utf8",
      );
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations(version) VALUES ($1)", [
        version,
      ]);
    }
  });
}
