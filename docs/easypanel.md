# Deploy with EasyPanel

[English](easypanel.md) · [Русский](easypanel.ru.md) · [Home](../README.md)

## Application

1. Install EasyPanel on your server and create a project named `icloud-mcp-hub`.
2. Add an **App** service named `hub`. Select GitHub source `lemilleur/icloud-mcp-hub`, branch `main`, build path `/`.
3. Choose the **Dockerfile** builder and the repository-root `Dockerfile`.
4. Set the environment variables below. Generate your own encryption key; do not use the placeholder.
5. Mount persistent storage at `/data`. The container runs as `node` (UID 1000); this user must be able to write the volume.
6. Assign your domain, enable HTTPS, and route it to the application's internal port **8788**.
7. Deploy one replica and verify `https://your-domain/healthz` returns `ok: true`.

```dotenv
NODE_ENV=production
ICLOUD_MCP_BIND=0.0.0.0
ICLOUD_MCP_PORT=8788
ICLOUD_MCP_USERS_FILE=/data/users.json
ICLOUD_MCP_ENCRYPTION_KEY=REPLACE_WITH_YOUR_64_HEX_CHARACTER_KEY
```

The Dockerfile starts the server automatically. Native MCP clients use `https://your-domain/mcp` and their Bearer token. If a client sends a browser `Origin`, configure the exact allowed origin using `ICLOUD_MCP_PUBLIC_URL`.

Unlike the standalone Compose file, an EasyPanel App uses its private application network and does not need a manually published host port. Keep `/data` on persistent storage, not the container's temporary filesystem.

## User administration

Open the service's terminal and use `node dist/index.js ...`. See the [hosted guide](setup-hosted.md) for `add-user`, safe password input through `--app-password-stdin`, permissions, token rotation and revocation. Do not put real Apple passwords into saved scripts or screenshots. There is no public administration route in this version.

## Updates and backups

- Deploy a reviewed commit from `main`; do not restart during active writes to Apple.
- Keep the same persistent volume and encryption key across deployments.
- Back up user data and keep a separate protected copy of the encryption key.
- Use one replica: MCP sessions and rate counters are process-local.
- Review application logs and `/healthz` after an update; the liveness probe does not validate Apple credentials.

## Dashboard and database

One domain is enough for `/`, `/api` and `/mcp` in the future application. The current backend only serves `/mcp` and `/healthz`.

PostgreSQL is not used yet. Once database-backed accounts are implemented, add an EasyPanel Postgres service and use its **internal** connection URL. The database does not need a public port or domain. The frontend can initially be served by the same application; a separate frontend service is optional.

EasyPanel deployment instructions follow the [App](https://easypanel.io/docs/services/app) and [Postgres](https://easypanel.io/docs/services/postgres) documentation. The Docker image still needs a real-server acceptance test.
