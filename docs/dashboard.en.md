# Personal dashboard

[Русский](dashboard.md) · [English](dashboard.en.md) · [Home](../README.en.md)

The React dashboard, REST API and Streamable HTTP MCP endpoint run in one Node.js application. PostgreSQL is a separate private service. One HTTPS domain serves `/`, `/api/*` and `/mcp`; `/healthz` checks database connectivity. No administrator account or Apple credentials are bundled.

## First use

1. Register with an email, name and a unique password of at least 12 characters. This creates a Hub account, separate from your Apple Account.
2. Open **Apple Account** and enter your Apple login and a dedicated [app-specific password](https://support.apple.com/en-ie/102654). Never enter your main Apple password. Pick services and your time zone, then check the connection.
3. Open **Services**. Choose the verified services the agent may use. Reading is enabled for selected services; writing, sending mail and deleting are separate opt-in permissions. Writes start disabled. IMAP and SMTP are checked independently: if SMTP fails, reading remains available and sending cannot be enabled until SMTP verification succeeds. Failed services stay disabled; partial success is shown individually.
4. Open **Connect an agent**, issue a personal token and copy the endpoint and client configuration. The full token is shown once. Store it in your agent's secret configuration.
5. Rotate or revoke a token at any time. Changing the Apple connection revokes its previous token and resets write permissions. Disconnecting removes stored Apple credentials and associated tokens; it does not delete Apple data.

The UI supports Russian and English and saves only the language preference in local storage. Tokens and passwords are never saved there.

For Alice AI, follow the [form and Authorization header guide](setup-alice.en.md). The HTTP header name is `Authorization`; its value is `Bearer YOUR_PERSONAL_TOKEN`, with your complete MCP token replacing the placeholder.

In Alice's HTTP header template field, enter `Bearer {token}` literally; paste the token itself into the separate Account token field below the template, without `Bearer`.

The [step-by-step website guide](https://apple.webcreww.ru/help/alice) is public. It is linked from the login screen, agent connection page and help. It shows Act → Plugins → + in Alice, the form fields and Apple app-password creation; personal details are hidden in the illustrations.

The Apple connection form provides illustrated help beside the login and password fields, covering separate Apple/iCloud Mail addresses and app-password creation. The agent page has an expandable step-by-step guide. The token issuance dialog separately illustrates where to paste the token in Alice. Illustrations contain no real secrets.

## Apple login and mailbox address

Calendar and Contacts accept an Apple login with any email domain. For mail, enter the **actual iCloud mailbox address** in the separate iCloud Mail address field, using an app password from the same Apple Account. iCloud Mail includes `@icloud.com`, `@me.com`, `@mac.com` and custom domains hosted by iCloud Mail.

This server cannot connect Gmail, Outlook/live.ru, Mail.ru or other external mail providers, even when that address is your Apple login. This does not affect Calendar or Contacts.

## Deployment configuration

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection URL; activates the dashboard mode |
| `PUBLIC_URL` | Canonical external origin, e.g. `https://apple.example.com`; HTTPS required in production |
| `ICLOUD_MCP_ENCRYPTION_KEY` | Random 32-byte key encoded as 64 hex characters, used for Apple credential encryption |
| `ICLOUD_MCP_BIND` | `0.0.0.0` inside a container |
| `ICLOUD_MCP_PORT` | Internal HTTP port, default `8788` |
| `TRUST_PROXY` | `1` only behind a trusted proxy that appends the real client IP; keep the application port private |

Run `npm ci`, `npm run build`, then `npm run serve`. The Dockerfile performs the build and starts the application as a non-root user. Migrations in `migrations/` run transactionally at startup under a PostgreSQL advisory lock. The runtime needs database schema creation privileges for migrations. Use a dedicated database and credentials for this project.

For local Docker Compose: copy `.env.example` to `.env`, set independent random values for `POSTGRES_PASSWORD` (hex recommended) and `ICLOUD_MCP_ENCRYPTION_KEY`, and run `docker compose up -d --build`. The app is bound to `127.0.0.1:8788`; PostgreSQL has no published port. The local Compose environment permits HTTP for development. Put HTTPS in front and set `PUBLIC_URL` and `NODE_ENV=production` for remote use.

Without `DATABASE_URL`, the existing file-backed CLI/server mode remains available; it has no dashboard. File-backed users are not automatically imported into PostgreSQL. CLI user-management commands deliberately refuse to run in dashboard mode.

## Security model and limits

- Hub passwords use salted scrypt (`N=131072, r=8, p=1`); at most two password derivations run concurrently.
- Browser sessions last seven days, use random secrets and store only SHA-256 hashes in PostgreSQL. Cookies are HttpOnly, SameSite=Lax and Secure on HTTPS. Password changes invalidate all browser sessions; settings can terminate other browser sessions.
- Mutating API requests require the canonical Origin; authenticated changes also require a session-bound CSRF token. Authentication, Apple checks and mutations have separate process-local rate limits.
- Apple passwords use AES-256-GCM. MCP tokens are random 256-bit secrets; the database stores hashes and a short display prefix. The operator can decrypt Apple credentials with the encryption key: users must trust the host.
- MCP requests authenticate on every request. Revocation, connection updates and permission changes invalidate active MCP sessions. Each user has one Apple connection and one active token.
- The UI grants no local file attachment access or permanent IMAP expunge. Deletion permissions can still delete calendar events and contacts, and move mail to trash.
- Deploy **one replica**: MCP session state and rate counters are held in memory. Restarts require agents to reconnect. Distributed session/rate storage is not implemented.
- Email ownership verification, password recovery, MFA, OAuth authorization and per-calendar/per-folder restrictions are not implemented. Email is a login identifier, not a verified identity. Back up access credentials; there is no “forgot password” flow.

Back up PostgreSQL and the encryption key separately. Losing the key makes saved Apple passwords unreadable. Restoring an old database can restore old sessions/tokens; revoke them before reopening a restored instance. Never commit `.env` or database dumps, and never log credentials or tokens. Self-hosting operators should configure protected off-server backups and monitor resource usage before opening public registration.

## Verification

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm audit --audit-level=moderate` cover the repository. Dashboard integration tests execute the production SQL against PostgreSQL/WASM (PGlite), with a test-only Apple checker. Production always checks actual Apple services. Apple interoperability requires acceptance testing using your own account; a successful health check only verifies the database.

See [security verification status](security-review.en.md) for completed checks, the Daybreak access restriction and outstanding work.
