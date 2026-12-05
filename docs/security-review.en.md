# Security verification status

[Русский](security-review.md) · [English](security-review.en.md) · [Home](../README.en.md)

This document records completed checks and outstanding work, rather than guaranteeing the absence of vulnerabilities. The latest local verification was performed on **December 5, 2026**, against code commit [`0b05b5e`](https://github.com/lemilleur/icloud-mcp-hub/commit/0b05b5e). Subsequent documentation changes do not themselves constitute another code audit.

## Completed checks

| Check | Result | What it establishes |
| --- | --- | --- |
| `npm test` | 107 tests across 14 files passed | Covered behavior works with mocked Apple services and local SQL/PGlite |
| `npm audit --audit-level=moderate` | 0 known vulnerabilities | npm's advisory database reported no findings for the installed dependency tree at the time of the request |
| `npm run typecheck`, `npm run lint`, `npm run build` | Passed for the same code | Type checking, static rules and compilation succeed |
| Public `/help/alice` guide | Checked without login on desktop and mobile | The page is accessible and images load; this does not verify Alice's access to iCloud |

Tests cover account isolation, encrypted Apple credential storage, permissions, token revocation and session invalidation. They do not use real users' contacts, calendars or mail.

## Daybreak

A scan was requested, but **scanning never started**. The access check returned `access: denied` and `isEligibleWorkspace: false`; the application displayed **“Your plan doesn’t support Defense Factory”**.

Continuing requires an account or workspace with a supported plan and Daybreak access. Once access is available, recheck setup, select `lemilleur/icloud-mcp-hub` and scan the current revision. No completed scan ID, report or verified Daybreak fixes exist yet. Installing the plugin alone does not grant scanning access.

## Outstanding work

- Run Daybreak, triage all findings, implement fixes with regression tests, and rescan changed code.
- Complete acceptance testing with a real Apple account: create the Alice plugin, authenticate, retrieve that account's iCloud calendars and verify revocation.
- Obtain independent review of the application and server configuration. A dependency audit does not replace this review.
- Verify operational readiness: protected off-server backups, tested restoration and monitoring. Documentation describing these controls does not establish that the operator has configured them.

Until these items are resolved, the project remains a development version. Do not describe it as having passed Daybreak or as guaranteed to prevent data leaks.

## Security boundaries

Apple passwords are encrypted, but the server needs access to them to authenticate with Apple. An operator holding the key can decrypt them; compromising both the application and its key is dangerous. An MCP token grants access to selected services until revoked and must be protected like a password.

The AI provider receives tool results. Read-only permissions restrict modification and deletion, but cannot prevent copying returned contacts and events. Per-calendar, per-contact and per-folder restrictions are not implemented.

See the [security model](../SECURITY.en.md) and [dashboard/PostgreSQL guide](dashboard.en.md) for implementation details and remaining limits.
