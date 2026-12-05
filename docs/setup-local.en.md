# Local stdio setup

[Русский](setup-local.md) · [English](setup-local.en.md) · [Home](../README.en.md)

Install Node.js 22.13+ and build the repository:

```bash
git clone https://github.com/lemilleur/icloud-mcp-hub.git
cd icloud-mcp-hub
npm ci
npm run build
```

Configure an agent that supports stdio. Replace the absolute path and supply your own Apple app-specific password using the client's protected credential settings when available:

```json
{
  "mcpServers": {
    "icloud": {
      "command": "node",
      "args": ["/absolute/path/icloud-mcp-hub/dist/index.js"],
      "env": {
        "ICLOUD_EMAIL": "you@icloud.com",
        "ICLOUD_APP_PASSWORD": "YOUR_APP_SPECIFIC_PASSWORD",
        "ICLOUD_SERVICES": "calendar,contacts",
        "ICLOUD_TIMEZONE": "Europe/Moscow",
        "ICLOUD_READ_ONLY": "true"
      }
    }
  }
}
```

On Windows, use an absolute path such as `C:/projects/icloud-mcp-hub/dist/index.js`. The process reads environment variables, not `.env` automatically. No MCP Bearer token or HTTPS is needed for stdio.

**Local defaults differ from hosted defaults:** without `ICLOUD_READ_ONLY=true`, sending mail and updating mail/calendars/contacts are enabled. Set `ICLOUD_ALLOW_SEND`, `ICLOUD_ALLOW_MAIL_WRITE`, `ICLOUD_ALLOW_CALENDAR_WRITE`, `ICLOUD_ALLOW_CONTACTS_WRITE` to `false` as appropriate. Deletion (`ICLOUD_ALLOW_DELETE`) and expunge (`ICLOUD_ALLOW_EXPUNGE`) default to `false`; read-only overrides all writes.

`ICLOUD_SERVICES` accepts `mail`, `calendar`, `contacts`. `ICLOUD_TIMEZONE` is an IANA timezone. Local mail attachments can read paths on the agent's machine; use `ICLOUD_ATTACHMENT_ROOT` to restrict them. Hosted mode blocks file attachments entirely. DAV requests are restricted to trusted Apple HTTPS endpoints in both modes.

Use `list_calendars` or `list_contacts` first. App-specific passwords require Apple two-factor authentication and can be revoked at [account.apple.com](https://account.apple.com). Never commit client configurations containing real credentials.
