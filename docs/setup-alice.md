# Connect to Alice AI

[English](setup-alice.md) · [Русский](setup-alice.ru.md) · [Dashboard](dashboard.md)

This example follows Alice AI's **New plugin** form shown in the Russian UI. It uses WebCreww's deployment at `https://apple.webcreww.ru`; replace the domain for your own instance.

## 1. Get your token

Open [Connect an agent](https://apple.webcreww.ru/agent) in Hub. Connect your Apple Account, select permissions under Features and create a token. Save the full token when it is shown.

Use the **MCP token issued by Hub**, not your Apple password or app-specific password. The masked prefix shown later does not authenticate. If you did not save the full token, replace it and update every connected agent; replacing it revokes the old token.

## 2. Fill in New plugin

| Field in the screenshot | Value |
| --- | --- |
| Icon / Иконка | Optional; uploads must be PNG, at least 256 × 256 pixels |
| Name / Название | `iCloud MCP Hub` |
| Description / Описание | `Access to my iCloud calendars, contacts and mail` |
| MCP server address / Адрес MCP-сервера | `https://apple.webcreww.ru/mcp` |
| Instruction / Инструкция | Optional; leave blank or use the example below |

Suggested instruction:

> Use this plugin to work with my iCloud calendars, contacts and mail. Change data only when I explicitly ask. Ask for confirmation before deleting data. Respect my time zone and available permissions.

## 3. Add the HTTP header

Expand **Advanced / Дополнительно**, find HTTP headers and add:

| Field | Value |
| --- | --- |
| Header name | `Authorization` |
| Header value | `Bearer YOUR_PERSONAL_TOKEN` |

**Replace `YOUR_PERSONAL_TOKEN` with your full Hub token.** Keep `Bearer` followed by one space. Do not add quotes or angle brackets. If a client accepts one complete header line, use:

```http
Authorization: Bearer YOUR_PERSONAL_TOKEN
```

Put the token only in the HTTP header value. Do not paste credentials into the description, instruction, URL or chat. Apple credentials stay in Hub. The new-token dialog also lets you copy the complete header value including `Bearer`.

If the client offers a transport setting, select **Streamable HTTP**. Hub requires no other authentication headers.

## 4. Test

Click **Create / Создать**, then ask Alice to list your iCloud calendars. Enable Calendar in Hub first and enable the plugin for the conversation if Alice offers that setting. UI labels may change between Alice versions; the essential settings are the `/mcp` URL and `Authorization` header.

- **401 / authentication failure:** check `Bearer`, the space, your complete token and whether an Apple connection update or token replacement revoked it.
- **Missing tools:** check services and permissions under Features. Changing permissions can require reconnecting the plugin.
- **No mail:** only iCloud Mail is supported. An external Apple login works for Calendar and Contacts but does not connect its Gmail, Outlook/live.ru or other external mailbox. Configure the actual iCloud mailbox address separately.

Official reference: [Plugins in Alice AI](https://alice.yandex.ru/support/ru/assistant/chat/plugins).
