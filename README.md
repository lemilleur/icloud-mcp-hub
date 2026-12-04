# iCloud MCP Hub

[English](README.md) · [Русский](README.ru.md)

Self-hosted access to **iCloud Calendar, Contacts and Mail** from AI agents through the Model Context Protocol. Run locally over stdio or provide an HTTPS endpoint with a separate token and permissions for each user.

**Author of this fork: WebCreww. License: MIT.** Based on [Michal Sevcik's original project](https://github.com/eruveo/icloud-mail-calendar-contacts-mcp). Original attribution and Git history are preserved.

> **Development version.** Includes registration, a Russian/English dashboard, PostgreSQL and MCP access management. Real Apple accounts require acceptance testing. An independent WebCreww project, not an Apple product.

## Features

| Service | Read | Write, when enabled |
| --- | --- | --- |
| Calendar / CalDAV | Calendars, events, recurrences, invitations | Create/update events and calendars, RSVP, delete events |
| Contacts / CardDAV | Contacts and groups | Create/update contacts and groups, delete contacts |
| Mail / IMAP + SMTP | Folders, search, messages | Send/reply/forward, drafts, flags, moves, trash, permanent deletion |

Mail means **iCloud Mail only**, not Gmail, Outlook or another mailbox used as your Apple login. The dashboard accepts a separate iCloud mailbox address; Calendar and Contacts still use your Apple login.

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

Open `http://localhost:8788`, register and connect Apple using the [dashboard guide](docs/dashboard.md). All writes are **off by default**. Enable only required operations. Compose uses development mode; remote access requires HTTPS and `NODE_ENV=production`.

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

- [Connect Alice AI — public guide, no login required](https://apple.webcreww.ru/help/alice)

- [Dashboard, PostgreSQL and security model](docs/dashboard.md)

| Topic | English | Русский |
| --- | --- | --- |
| Hosted setup, users, permissions, tokens | [Guide](docs/setup-hosted.md) | [Инструкция](docs/setup-hosted.ru.md) |
| Alice AI: form fields and HTTP header | [Guide](docs/setup-alice.md) | [Инструкция](docs/setup-alice.ru.md) |
| EasyPanel | [Guide](docs/easypanel.md) | [Инструкция](docs/easypanel.ru.md) |
| Local stdio | [Guide](docs/setup-local.md) | [Инструкция](docs/setup-local.ru.md) |
| Security | [Policy](SECURITY.md) | [Безопасность](SECURITY.ru.md) |
| Contributing | [Guide](CONTRIBUTING.md) | [Участие](CONTRIBUTING.ru.md) |

## Development

```bash
npm ci
npm run typecheck
npm run lint
npm test
npm run build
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
