# Security

[Русский](SECURITY.md) · [English](SECURITY.en.md)

## Trust model

This service holds app-specific passwords that can access users' iCloud services. The operator controls the encryption key and can decrypt credentials and observe Apple responses. Encryption at rest does not hide data from the operator. Data returned to an agent is also subject to that agent provider's processing.

Use a dedicated app password for this connection. The service's own code includes no telemetry or maintainer-controlled collection endpoint. Standard traffic goes to Apple, the connected agent, and an operator-configured store if enabled.

## Implemented controls

- AES-256-GCM encryption for Apple passwords; random 32-byte Bearer tokens stored as SHA-256 hashes.
- User-bound MCP sessions, invalidated on configuration/token changes. Foreign or unknown session IDs return 404.
- Explicit write opt-in for new hosted users. Existing permissions are preserved on upgrade.
- DAV credentials sent only to exact trusted Apple HTTPS host patterns, including validated shard redirects; non-default ports, URL credentials and unsafe paths are rejected.
- Individual event/contact URLs must belong to collections discovered for the connected account; collection deletion through resource tools is blocked.
- Sensitive log fields and authorization strings are redacted. Hosted error logs omit arbitrary upstream messages.
- User and pre-authentication rate limits; bounded limiter memory; 4 sessions/user, 128/process; 30-minute idle expiry.
- Default 256 KiB HTTP input cap, 2,000 tool input elements, 16 MiB DAV response cap, and 2 MiB downloaded mail source cap. Truncated mail is marked accordingly.
- Hosted file attachments blocked; SMTP URL loading disabled. Local attachment paths can be constrained with `ICLOUD_ATTACHMENT_ROOT`.
- Exclusive locking and atomic replacement for JSON writes; private file permissions on systems that support them.
- Container runs as unprivileged `node`. Standalone Compose publishes only localhost; remote access uses a TLS proxy.

Local stdio retains its original write-enabled defaults. `ICLOUD_READ_ONLY=true` disables all writes. A permitted calendar write with attendees may cause Apple to send invitation emails.

## Remaining limits

Read-only mode prevents changes, but cannot prevent copying data already returned to the agent. Selected services are available as a whole: per-calendar, per-contact and per-folder restrictions are not implemented. If an MCP token leaks, revoke it in the dashboard; if an Apple credential is suspected to be compromised, also revoke the app-specific password in Apple Account.

PostgreSQL mode includes public registration, salted scrypt password hashes, hashed browser sessions, Origin/CSRF checks and indexed MCP token lookup. See the [dashboard security model](docs/dashboard.en.md). Email ownership verification, password recovery, MFA, OAuth and distributed MCP session storage are not implemented. Run one backend replica. Legacy KV adapters have non-transactional indexes. Access to data remains limited by Apple's account authorization as well as the service checks.

Revocation takes effect on subsequent requests; in-flight writes cannot be recalled. Memory/cap limits reduce abuse but do not replace proxy limits, monitoring or independent review. Passing tests or a clean dependency audit is not proof that all vulnerabilities are absent.

## Audit status

See [security verification status](docs/security-review.en.md) for recorded results and outstanding checks. As of December 5, 2026, Daybreak has not run because of a plan restriction. The project has not passed independent review, and the complete Alice → MCP → iCloud acceptance test remains unverified. Successful local tests must not be presented as a completed security audit.

## Operating checklist

Use HTTPS; keep private volumes and the encryption key out of Git; back them up separately. Review existing users' rights before exposing an upgraded service. Remove a stale store lock only after confirming its writer has exited. Keep dependencies and container images maintained. For a restricted deployment, an additional perimeter such as Tailscale or Cloudflare Access can be used if the agent supports it.

## Report a vulnerability

Use GitHub private vulnerability reporting if enabled for this repository. Otherwise contact the maintainer through [their profile](https://github.com/lemilleur) to arrange a private channel. Do not publish real tokens, passwords, user data or a working exploit against another person's deployment in a public issue. No report is sent automatically by this application.
