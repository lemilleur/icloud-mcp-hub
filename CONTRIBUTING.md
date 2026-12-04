# Contributing

[English](CONTRIBUTING.md) · [Русский](CONTRIBUTING.ru.md)

Use Node.js 22.13+ (Node.js 24 recommended). Create a branch, run `npm ci`, and keep changes focused. Before a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

For security fixes, add a regression test showing the denied action and the permitted normal operation. Tests must use mocked Apple data or local test services; never require a real account. Check documentation links and update both English and Russian instructions when behavior changes.

Do not commit `.env`, user stores, tokens, app passwords, private keys or real mailbox/calendar/contact data. Keep lock-file changes reproducible. Explain behavior changes and relevant validation in the pull request. For vulnerabilities, follow [SECURITY.md](SECURITY.md) instead of publishing sensitive evidence.

Contributions are distributed under the project's [MIT license](LICENSE). Preserve upstream attribution.
