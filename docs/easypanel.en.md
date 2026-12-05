# Deploy with EasyPanel

[Русский](easypanel.md) · [English](easypanel.en.md) · [Home](../README.en.md)

## PostgreSQL

1. Create a project named `icloud-mcp-hub`.
2. Add a **Postgres** service named `postgres`, image `postgres:17-alpine`, database and user `hub`. Use a strong generated password.
3. Keep the database port private. Use its internal connection URL from EasyPanel. For these names the internal hostname is `icloud-mcp-hub_postgres`, port `5432`.
4. Configure protected, external backups. The database volume must survive deployments.

## Application

1. Add an **App** service named `hub` in the same project.
2. Select Git source `https://github.com/lemilleur/icloud-mcp-hub.git`, branch `main`, path `/`.
3. Choose the **Dockerfile** builder with repository-root `Dockerfile`.
4. Set the environment variables below with real generated secrets. URL-encode special characters in the database password when constructing `DATABASE_URL`.
5. Assign your domain, enable HTTPS and route to internal HTTP port **8788**. Do not publish the application or database ports on the host.
6. Deploy **one replica**. The Dockerfile builds React and Node and starts the server as `node`. Application data resides in PostgreSQL; the dashboard does not need a `/data` volume.
7. Verify `https://your-domain/healthz` returns `ok: true` and `database: connected`, then open the site and register.

```dotenv
NODE_ENV=production
PUBLIC_URL=https://apple.example.com
DATABASE_URL=postgresql://hub:URL_ENCODED_PASSWORD@icloud-mcp-hub_postgres:5432/hub
ICLOUD_MCP_ENCRYPTION_KEY=REPLACE_WITH_YOUR_64_HEX_CHARACTER_KEY
ICLOUD_MCP_BIND=0.0.0.0
ICLOUD_MCP_PORT=8788
TRUST_PROXY=1
```

Generate the encryption key with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Keep it unchanged across deploys and back it up separately from PostgreSQL. EasyPanel's proxy terminates TLS; the private application connection uses HTTP. `TRUST_PROXY=1` is appropriate only when traffic reaches the app through that trusted proxy.

## Use and updates

Users register themselves, connect Apple, choose permissions and issue tokens in the [dashboard](dashboard.en.md). Agents use `https://your-domain/mcp` with their Bearer token. The app checks this token on every request. No CLI user provisioning is needed in PostgreSQL mode.

Deploy reviewed commits from `main`. Startup migrations are transactionally applied under a database advisory lock. Back up before schema changes; do not roll an older app over a newer schema without checking compatibility. MCP sessions and rate limits are process-local: keep one replica and expect agents to reconnect after a restart. Check health and logs after every deploy.

Back up the database and encryption key separately. Automatic off-server backups must be configured by the operator. Email verification, password recovery and OAuth are not implemented. Test a real Apple account before inviting users; the health endpoint checks only PostgreSQL.

The public user guide is available at `/help/alice` on your domain without authentication. Publishing a guide does not establish a completed application audit; review [verification status and outstanding work](security-review.en.md) before inviting users.

The optional legacy mode without `DATABASE_URL` still uses `/data/users.json` and [CLI administration](setup-hosted.en.md); it does not provide the dashboard. Existing file users are not imported automatically.

EasyPanel references: [App](https://easypanel.io/docs/services/app), [Postgres](https://easypanel.io/docs/services/postgres).

Public landing and guide HTML is generated at build time. See [search setup](seo.en.md) for ownership verification variables, indexing and catalog application materials.
