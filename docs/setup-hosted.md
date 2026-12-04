# Hosted setup

[English](setup-hosted.md) · [Русский](setup-hosted.ru.md) · [Home](../README.md)

> This guide describes legacy file/KV/Redis mode. For PostgreSQL and web registration use the [dashboard guide](dashboard.md). Do not set `DATABASE_URL` for these CLI commands.
## Start the server

Follow the [Docker quick start](../README.md#quick-start-with-docker). Service: `hub`. Internal port: `8788`. Compose publishes `127.0.0.1:8788`; add an HTTPS reverse proxy for agents. Back up the `icloud-data` volume and encryption key separately.

## Create a user

In Bash, enter a dedicated Apple app password without echoing it or passing it in process arguments:

```bash
read -rs -p 'Apple app-specific password: ' APP_PASSWORD
printf '\n'
printf '%s\n' "$APP_PASSWORD" | docker compose exec -T hub node dist/index.js add-user \
  --id alice --email alice@icloud.com --app-password-stdin \
  --services calendar,contacts --timezone Europe/Moscow
unset APP_PASSWORD
```

Save the printed token immediately: only its hash is stored. Credentials are encrypted. `add-user` does not validate them against Apple; the first real read checks connectivity. A future dashboard will add connection checks.

**All hosted writes default to off.** Append the needed flags:

| Flag | Allows |
| --- | --- |
| `--allow-calendar-write` | Create/update events and calendars, RSVP |
| `--allow-contacts-write` | Create/update contacts and groups |
| `--allow-send` | Send email |
| `--allow-mail-write` | Drafts, flags, folders, message moves |
| `--allow-delete` | Delete events/contacts and trash mail across enabled services |
| `--allow-expunge` | Permanently delete mail |
| `--read-only` | Disable all writes, overriding other flags |

`--services` accepts `mail`, `calendar`, `contacts`. Local stdio defaults allow writes unless disabled. Existing user records retain their stored permissions after upgrading; review them explicitly.

## Tokens

```bash
docker compose exec hub node dist/index.js list-users
docker compose exec hub node dist/index.js rotate-token --id alice
docker compose exec hub node dist/index.js revoke-user --id alice
```

Old or revoked tokens fail on the next request. Changing permissions, credentials or token invalidates old sessions; initialize the MCP connection again. Already-started operations cannot be recalled. Start agent testing with `list_calendars`, `list_contacts` or `list_mailboxes`. Calendar attendees may trigger real invitation emails.

## Environment

| Variable | Default | Purpose |
| --- | --- | --- |
| `ICLOUD_MCP_ENCRYPTION_KEY` | Required | 32 bytes as 64 hex characters or Base64 |
| `ICLOUD_MCP_USERS_FILE` | `./data/users.json` | User store path |
| `ICLOUD_MCP_BIND` | `127.0.0.1` | Use `0.0.0.0` inside a managed container |
| `ICLOUD_MCP_PORT` | `8788` | Internal HTTP port |
| `ICLOUD_MCP_RATE_LIMIT` | `60` | Requests per user per window |
| `ICLOUD_MCP_RATE_WINDOW_MS` | `60000` | Window duration |
| `ICLOUD_MCP_MAX_BODY_BYTES` | `262144` | Request body cap |
| `ICLOUD_MCP_PUBLIC_URL` | Unset | Exact allowed browser origin, e.g. `https://icloud.example.com` |

Node reads environment variables, not `.env` automatically. For a non-Docker deployment, run `npm ci`, `npm run build`, provide the key and store path through your process manager, then `node dist/index.js serve`. CLI commands are the same without the `docker compose exec ...` prefix.

Native agents normally omit `Origin`. Other browser origins are rejected; CORS is not enabled. A pre-authentication limit allows 300 requests/minute per socket peer. Behind a proxy, clients can share that allowance; apply edge limits and do not trust arbitrary forwarded-IP headers.

Sessions are limited to 4/user and 128/process, with a 30-minute idle expiry. Sessions and counters live in memory: run one replica. PostgreSQL and distributed coordination are planned.

## Storage and upgrades

File writes use an exclusive `.lock` directory and atomic replacement. A crashed writer can leave a lock: verify it is no longer running and back up the store before removing a stale lock. Do not remove an active lock.

Legacy Redis/KV adapters remain available via `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN`; their multi-key indexes are not transactional. Use the default file store for this release. Public onboarding needs the planned database-backed accounts.

From the original Compose configuration, migrate explicitly: the service is now `hub`, storage is a named volume instead of `./data`, and the container runs as `node` (UID 1000). A new volume does not import old data. Bind-mounted storage must be private and writable by UID 1000.

## Troubleshooting

| Symptom | Action |
| --- | --- |
| 401 | Check Bearer header and token rotation/revocation |
| Session 404 | Expired, unknown, invalidated or foreign session; initialize again |
| 429 | Request/session limit; close idle sessions and retry later |
| 413 | Reduce request size |
| Apple auth error | Check app password, login and enabled iCloud service |
| Decryption error | Restore the original encryption key |
| `/data` EACCES | Check UID 1000 storage permissions |
| Proxy 502 | Check app startup, bind address and target port |

See [EasyPanel](easypanel.md) and [Security](../SECURITY.md). Node/Docker supports all three services; Cloudflare Workers supports only Calendar/Contacts.
