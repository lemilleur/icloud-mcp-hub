# Contributing

[Русский](CONTRIBUTING.md) · [English](CONTRIBUTING.en.md)

Use Node.js 22.13+ (Node.js 24 recommended). Create a branch, run `npm ci`, and keep changes focused. Before a pull request:

```bash
npm run typecheck
npm run lint
npm test
npm run build
npm audit
```

For security fixes, add a regression test showing the denied action and the permitted normal operation. Tests must use mocked Apple data or local test services; never require a real account. Check documentation links and update both English and Russian instructions when behavior changes.

Russian is the primary documentation language: `README.md`, `SECURITY.md`, `CONTRIBUTING.md`, `CHANGELOG.md` and `docs/*.md`. English versions use `.en.md`. Existing `.ru.md` paths remain compatible copies of the Russian documents; update them alongside the primary files. Each document should begin with Russian and English links.

Update [verification status](docs/security-review.en.md) only from actual results, naming the date and checked commit. Never report an unstarted or unfinished scan as successful. Hide personal data and secrets before publishing user-supplied screenshots.

Do not commit `.env`, user stores, tokens, app passwords, private keys or real mailbox/calendar/contact data. Keep lock-file changes reproducible. Explain behavior changes and relevant validation in the pull request. For vulnerabilities, follow [SECURITY.md](SECURITY.en.md) instead of publishing sensitive evidence.

Contributions are distributed under the project's [MIT license](LICENSE). Preserve upstream attribution.
