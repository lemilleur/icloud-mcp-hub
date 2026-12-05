# iCloud MCP Hub

[Русский](README.md) · [English](README.en.md)

**iCloud plugin for Alice AI** and self-hosted access to **iCloud Calendar, Contacts and Mail** from AI agents through the Model Context Protocol. Run locally over stdio or provide an HTTPS endpoint with a separate token and permissions for each user.

**Author of this fork: WebCreww. License: MIT.** Based on [Michal Sevcik's original project](https://github.com/eruveo/icloud-mail-calendar-contacts-mcp). Original attribution and Git history are preserved.

> **Development version.** Includes registration, a Russian/English dashboard, PostgreSQL and MCP access management. Real Apple accounts require acceptance testing. An independent WebCreww project, not an Apple product.

Russian is the primary documentation language. Choose **English** at the beginning of any guide for its English version.

## For users

1. Open the [project website](https://apple.webcreww.ru) and create a Hub account.
2. Connect your Apple Account using a dedicated app-specific password, never your main Apple password.
3. Select the services and permissions your agent may use, then create a personal MCP token.
4. Add a plugin to Alice AI using the [illustrated guide](https://apple.webcreww.ru/en/help/alice): Act → Plugins → + beside Search. The MCP endpoint is `https://apple.webcreww.ru/mcp`.

The guide is public and requires no login. Users of the hosted service do not need Node.js or Docker. To run your own server, use [EasyPanel](docs/easypanel.en.md) or the quick start below.

Data returned to an agent is processed by its provider, and the server operator can technically decrypt stored Apple credentials. Read-only access prevents changes, but does not prevent copying returned data. See the [security model](SECURITY.en.md).

**Verification status, December 5, 2026:** 109 tests passed and npm audit reported no known dependency vulnerabilities. Daybreak could not run because of a plan restriction; independent review and the complete Alice → MCP → iCloud acceptance test remain unfinished. This is not a public-launch certification. [Detailed status](docs/security-review.en.md).

## Features

| Service | Read | Write, when enabled |
| --- | --- | --- |
| Calendar / CalDAV | Calendars, events, recurrences, invitations | Create/update events and calendars, RSVP, delete events |
| Contacts / CardDAV | Contacts and groups | Create/update contacts and groups, delete contacts |
| Mail / IMAP + SMTP | Folders, search, messages | Send/reply/forward, drafts, flags, moves, trash |

Mail means **iCloud Mail only**, not Gmail, Outlook or another mailbox used as your Apple login. The dashboard accepts a separate iCloud mailbox address; Calendar and Contacts still use your Apple login.

Permanent IMAP expunge is blocked in the dashboard. It is available only in local or legacy hosted mode with an explicit permission.

Notes, modern Reminders, iMessage, Safari, Photos, Drive and Keychain are outside this project's supported app-password interfaces.

## Requirements

- Node.js **22.13+**; Docker uses Node.js 24.
- Apple Account with two-factor authentication and a dedicated [app-specific password](https://support.apple.com/en-ie/102654).
- For remote access: persistent storage, a domain and HTTPS.

## Quick start with Docker

```bash
git clone https://github.com/lemilleur/icloud-mcp-hub.git
cd icloud-mcp-hub
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

Run the generator twice. Set independent values for `ICLOUD_MCP_ENCRYPTION_KEY` and `POSTGRES_PASSWORD` in `.env`, then:

```bash
docker compose up -d --build
curl http://127.0.0.1:8788/healthz
```

Compose publishes **localhost only**. Place an HTTPS proxy in front for remote access. The `postgres-data` named volume keeps the database; back it up separately from the encryption key. Losing the key makes stored Apple passwords unreadable.

Open `http://localhost:8788`, register and connect Apple using the [dashboard guide](docs/dashboard.en.md). All writes are **off by default**. Enable only required operations. Compose uses development mode; remote access requires HTTPS and `NODE_ENV=production`.

## Connect an agent

For a client supporting Streamable HTTP and custom headers:

```json
{
  "mcpServers": {
    "icloud": {
      "url": "https://icloud.example.com/mcp",
      "headers": { "Authorization": "Bearer YOUR_PERSONAL_TOKEN" }
    }
  }
}
```

The JSON wrapper depends on the agent. Never put tokens in URLs or chat messages. Clients requiring OAuth instead of a configurable Bearer header need an additional authorization integration; OAuth is not implemented here.

## Documentation

- [Connect Alice AI — public guide, no login required](https://apple.webcreww.ru/en/help/alice)

- [Dashboard, PostgreSQL and security model](docs/dashboard.en.md)

| Topic | English | Русский |
| --- | --- | --- |
| Hosted setup, users, permissions, tokens | [Guide](docs/setup-hosted.en.md) | [Инструкция](docs/setup-hosted.md) |
| Alice AI: form fields and HTTP header | [Guide](docs/setup-alice.en.md) | [Инструкция](docs/setup-alice.md) |
| Search and the Alice AI plugin catalog | [Guide](docs/seo.en.md) | [Инструкция](docs/seo.md) |
| EasyPanel | [Guide](docs/easypanel.en.md) | [Инструкция](docs/easypanel.md) |
| Local stdio | [Guide](docs/setup-local.en.md) | [Инструкция](docs/setup-local.md) |
| Other agent hosts | [Guide](docs/setup-grok-bot.en.md) | [Инструкция](docs/setup-grok-bot.md) |
| Security | [Policy](SECURITY.en.md) | [Безопасность](SECURITY.md) |
| Verification results and outstanding checks | [Status](docs/security-review.en.md) | [Статус](docs/security-review.md) |
| Contributing | [Guide](CONTRIBUTING.en.md) | [Участие](CONTRIBUTING.md) |
| Change history | [Changelog](CHANGELOG.en.md) | [Изменения](CHANGELOG.md) |

## Development

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
npm run check:public
npm audit
```

Tests use mocked Apple services and local HTTP servers; no Apple credentials are needed. The build supports Windows, Linux and macOS. No npm package or prebuilt container has been published by this fork; build from source.

## Roadmap

- Email ownership verification, account recovery and optional MFA.
- OAuth authorization for agents requiring it.
- Distributed MCP sessions and rate limiting for multiple replicas.
- Independent security review before public onboarding.

## Authors and license

**WebCreww** maintains this fork and its security hardening. **Michal Sevcik / [eruveo](https://github.com/eruveo)** created the original integration. Both are credited in [LICENSE](LICENSE). Distributed under MIT, without warranty. Apple and iCloud names belong to their respective owners.
