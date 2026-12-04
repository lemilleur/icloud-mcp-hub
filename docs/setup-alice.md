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

## 3. Configure API token under Advanced

Expand **Advanced / Дополнительно** in Alice's actual form and set:

| Field | Value |
| --- | --- |
| Connection protocol / Протокол подключения | `Streamable HTTP` |
| Authentication method / Способ авторизации | API token / API-токен |
| HTTP header name / Имя HTTP-заголовка | `Authorization` |
| HTTP header template / Шаблон HTTP-заголовка | `Bearer {token}` |

**Enter `Bearer {token}` literally:** include the braces, use one space after `Bearer`, and omit quotes. This is a template, not a secret field. Do not paste your personal token into the template or select OAuth: Hub uses Bearer authentication.

When connecting the plugin, Alice may ask for the actual **API token**. Paste only the complete Hub token into that protected field, **without `Bearer`**. Alice substitutes it for `{token}`. The template already includes the prefix; entering it again would duplicate it.

Do not paste credentials into the description, instruction, URL or chat. Apple credentials stay in Hub.

Other MCP clients may request a complete HTTP header **value** instead of a **template**. Those clients use `Bearer YOUR_PERSONAL_TOKEN`, replacing the placeholder with the actual token:

```http
Authorization: Bearer YOUR_PERSONAL_TOKEN
```

Do not confuse this complete value with Alice's literal template `Bearer {token}`.

## 4. Test

Click **Create / Создать**, connect the plugin and enter the API token in the protected field if Alice requests it. Then ask Alice to list your iCloud calendars. Enable Calendar in Hub first and enable the plugin for the conversation if Alice offers that setting. UI labels may change between Alice versions; the essential settings are the `/mcp` URL and `Authorization` header.

- **401 / authentication failure:** check the `Bearer {token}` template, the complete token without a prefix in the separate token field, and whether an Apple connection update or replacement revoked it.
- **Missing tools:** check services and permissions under Features. Changing permissions can require reconnecting the plugin.
- **No mail:** only iCloud Mail is supported. An external Apple login works for Calendar and Contacts but does not connect its Gmail, Outlook/live.ru or other external mailbox. Configure the actual iCloud mailbox address separately.

Official reference: [Plugins in Alice AI](https://alice.yandex.ru/support/ru/assistant/chat/plugins).
