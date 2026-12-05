# Changelog

[Русский](CHANGELOG.md) · [English](CHANGELOG.en.md)

## [Unreleased]

- Send Russian display titles in both MCP title fields for all 27 tools, preserving identifiers and safety hints. Permission prompt rendering remains client-controlled.


- Add a public iCloud plugin landing page for Alice AI, separate Russian/English URLs and pre-rendered public HTML.
- Add sitemap, robots.txt, canonical, hreflang, Open Graph, structured data, private-route noindex and optional search ownership meta tags.
- Convert screenshots to WebP at build time; document search setup and catalog application materials. Billing remains unchanged.


- Clarify Russian/English dashboard, error and empty-state copy; stop displaying unknown internal event codes to users.
- Add illustrated help to the Apple connection form and token issuance dialog; make the agent guide expandable and remove the outdated header example.

- Make Russian the primary language of README, security, contribution and setup documentation; provide optional `.en.md` versions and preserve existing `.ru.md` paths.
- Publish a public Alice AI guide at `/help/alice`, with numbered plugin navigation, form/header examples and Apple app-password screenshots with personal details hidden.
- Document current verification results and the Daybreak plan restriction; distinguish completed local checks from unfinished security and live Apple acceptance reviews.
- Correct legacy setup examples to run a separate file-backed container instead of using PostgreSQL Compose for unsupported CLI provisioning.

- Separate Apple Account login from the iCloud mailbox address; preserve IMAP access when SMTP verification fails and show sanitized per-service diagnostics.
- Replace time-zone suggestions with a native dropdown.

- Add a Russian/English React dashboard with registration, login, account settings and password changes.
- Add PostgreSQL persistence, transactional startup migrations, hashed browser sessions and CSRF protection.
- Verify Apple services before storing encrypted credentials; enable services and write/delete permissions independently.
- Issue one-time MCP tokens, rotate/revoke access, disconnect Apple and delete Hub accounts.
- Serve frontend, REST API and MCP in one container; provide private PostgreSQL Compose and EasyPanel setup.
- Add SQL-backed integration tests for account isolation, credential storage, permissions and token/session invalidation.

## [0.2.0] - 2026-12-04

### Security

- Bind MCP sessions to their owner and stored configuration; invalidate stale sessions after credential, token or permission changes.
- Validate Apple DAV destinations and redirects before authentication; limit resource operations to accessible collections.
- Fix sensitive log field redaction; bound HTTP input, tool validation, DAV responses, mail downloads and session/limiter memory.
- Require explicit write permissions for new hosted users; accept CLI app passwords through stdin.
- Serialize file-store writes across processes and run containers without root privileges.
- Update direct and transitive dependencies and adapt to current library APIs.

### Project

- Rename this fork to `icloud-mcp-hub`, maintained by WebCreww; preserve Michal Sevcik's original MIT attribution and history.
- Add English/Russian setup, security, contribution and EasyPanel documentation.
- Require Node.js 22.13+ and use Node.js 24 for Docker; make the build cross-platform.

### Upgrade notes

- Compose now uses service `hub`, a persistent named volume and localhost-only port publishing. Migrate existing bind-mounted data explicitly.
- Existing users keep their stored permissions. Review them before enabling remote access.
- At this historical release, the dashboard, signup and PostgreSQL integration were planned; they are now implemented in Unreleased above.

## [0.1.0] - 2026-10-01

### Added

- `icloud-mail-calendar-contacts-mcp`, a stdio MCP server for iCloud Mail (IMAP + SMTP), Calendar (CalDAV), and Contacts (CardDAV).
- Hosted Streamable HTTP mode (`/mcp`, `/healthz`) with per-user bearer tokens, AES-256-GCM at rest, owner CLI (`add-user`, `list-users`, `revoke-user`, `rotate-token`), and per-user permission flags.
- Storage: JSON file (Docker/Node), Cloudflare KV, Upstash Redis REST (Vercel).
- Permission model: `ICLOUD_READ_ONLY`, `ICLOUD_ALLOW_SEND`, `ICLOUD_ALLOW_*_WRITE`, `ICLOUD_ALLOW_DELETE`, `ICLOUD_ALLOW_EXPUNGE`.
- Tests mock IMAP, SMTP, DAV, auth, and encryption. No live iCloud account required.
