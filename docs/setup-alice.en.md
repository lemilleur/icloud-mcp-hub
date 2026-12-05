# Connect Alice AI in 5 steps

[Русский](setup-alice.md) · [English](setup-alice.en.md) · [Dashboard](https://apple.webcreww.ru/agent)

This guide is also available [on the website with screenshots, without signing in](https://apple.webcreww.ru/help/alice).
Get your personal token on our site, then fill in one form in Alice. No MCP knowledge is needed: copy the values below. This example uses WebCreww's server at `https://apple.webcreww.ru`.

## 1. Get your token on our site

1. Register or sign in at [apple.webcreww.ru](https://apple.webcreww.ru).
2. Connect your Apple Account under **Apple Account**, using a dedicated app password.
3. Enable the services you need under **Features**. Enable **Calendar** for the calendar test.
4. Open **Connect an agent → Create token**.
5. Click **Copy next to the token itself** and save the complete string. It cannot be displayed again.

The token is your personal MCP access key, **not your Apple password or app password**. Use an already saved token if you have one; creating another is unnecessary. The masked display prefix shown later will not authenticate.

Enter your Apple login and iCloud mailbox address separately. The second field appears when Mail is selected:

![1 — Apple Account login, 2 — iCloud Mail address.](../web/src/assets/hub-apple-connection.png)

### Where to get an Apple app-specific password

1. Sign in to your Apple Account at [account.apple.com](https://account.apple.com).
2. Choose **Sign-In and Security**, then **App-Specific Passwords**.
3. Click the blue **+** (or **Generate an app-specific password**), name it `iCloud MCP Hub` and confirm.
4. Copy the generated password into the **App-specific password** field when connecting your Apple Account on our website. Your regular Apple password will not work here.

Expand **Where do I get an app-specific password?** in the [website guide](https://apple.webcreww.ru/help/alice) to see both Apple screens. Personal details are hidden in the screenshots.

![Apple Account: Sign-In and Security → App-Specific Passwords.](../web/src/assets/apple-app-password-settings.png)

![The blue + creates a new app-specific password.](../web/src/assets/apple-app-password-create.png)

## 2. Open Alice's plugin form

Open [Alice AI](https://alice.yandex.ru) in a new tab and sign in to your Yandex account.

1. At the top left, choose **Act / Действуй!** next to **Chat / Чат**.
2. Choose **Plugins / Плагины** in the left menu. The top tab should also be **Plugins / Плагины**, rather than **Skills / Навыки**.
3. Click the round **+ immediately to the right of Search / Поиск** to open **New plugin / Новый плагин**.

If you already see the plugin list, start at step 3. You are adding a custom plugin, so you do not need to find iCloud MCP Hub in the existing list.

![Three buttons: Act, Plugins, +. Personal history is hidden.](../web/src/assets/alice-open-plugins.png)

| Field in Alice | What to do |
| --- | --- |
| Icon / Иконка | Skip it, or upload PNG at least 256 × 256 pixels |
| Name / Название | Paste `iCloud MCP Hub` |
| Description / Описание (required, up to 200 characters) | Paste the text from the block below |
| MCP server address / Адрес MCP-сервера | Paste `https://apple.webcreww.ru/mcp` |
| Instruction / Инструкция | You can leave this empty |

Template for the required **Description / Описание** field:

```text
iCloud calendars, contacts and mail: view and create events, find contacts, read and send mail. Changes and deletion require enabled permissions.
```

Optional instruction:

> Use this plugin to work with my iCloud calendars, contacts and mail. Change data only when I explicitly ask. Ask for confirmation before deleting data. Respect my time zone and available permissions.

![Example: the New plugin window.](../web/src/assets/alice-new-plugin.png)

## 3. Expand Advanced

Click **Advanced / Дополнительно** in the same form. Choose **API token / API-токен** as the authentication method; the header and token fields will appear.

> **IMPORTANT: include `Bearer`.** The **HTTP header template** must contain literal **`Bearer {token}`**: Bearer, one space and `{token}` with braces. Using only `{token}` is incorrect. Paste your full MCP token separately into **Account token**, without `Bearer`.

![IMPORTANT: the correct Bearer {token} template is highlighted; this example contains no real token.](../web/src/assets/alice-bearer-important.png)

| Field in Alice | Select or paste |
| --- | --- |
| Connection protocol / Протокол подключения | `Streamable HTTP` |
| Authentication method / Способ авторизации | API token / API-токен |
| HTTP header name / Имя HTTP-заголовка | `Authorization` |
| HTTP header template / Шаблон HTTP-заголовка | `Bearer {token}` |

**Copy `Bearer {token}` literally.** Do not replace anything: retain Bearer, one space and `{token}` with braces. Your personal token goes in a **different field in the next step**. Do not choose No authentication or OAuth.


## 4. Fill in Account token

Scroll down in the form. **Account token / Токен аккаунта** is below **HTTP header template / Шаблон HTTP-заголовка**.

**Paste the complete token copied in step 1 into this field.**

- Only the token: **no `Bearer`**, quotes or braces.
- Do not enter your Apple password or app password.
- Do not enter `{token}` here: that text belongs only in the template above.

Alice substitutes this secret for `{token}` in the template. Do not put secrets in the description, instruction, server address or chat.

Your selected AI service receives data returned by the plugin's tools. Enable only the services you need. Read-only mode prevents changes, but cannot prevent copying returned data. See the [security model](../SECURITY.en.md) and [verification status](security-review.en.md) for limitations.

## 5. Click Create and test

Click **Create / Создать** at the bottom of the form. Enable the **iCloud MCP Hub** plugin for the conversation if Alice offers that option. Then ask:

> List my iCloud calendars.

Enable **Calendar** under Features on our site for this test. The expected result is a list of calendars specifically from iCloud. If you see an error, check the table below. Following the guide alone does not confirm a successful connection.

## If it does not work

| Problem | What to check |
| --- | --- |
| Authentication failure / 401 | Account token contains your complete token without Bearer; the template contains literal `Bearer {token}` |
| Lost token | Replace it in Hub and update Alice. The old token stops working in every agent |
| Missing calendars | Check your Apple connection, Calendar service and whether iCloud MCP Hub is enabled in the conversation |
| Apple was reconnected or permissions changed | Updating the Apple connection revokes the token. Permission changes may require reconnecting the plugin |
| Gmail or Outlook/live.ru mail does not connect | Only iCloud Mail is supported. An external address can be an Apple login for Calendar and Contacts but does not connect its external mailbox |

## Other MCP clients

Some clients accept a complete HTTP header value instead of a template. Those use `Authorization: Bearer YOUR_PERSONAL_TOKEN`, replacing the placeholder with your complete token.

Alice instead uses **the literal `Bearer {token}` template and a separate Account token field**, as shown above.

Official reference: [Plugins in Alice AI](https://alice.yandex.ru/support/ru/assistant/chat/plugins).

## Action labels in permission prompts

The server sends Russian display names in both MCP `title` and `annotations.title`, such as “Создать событие в календаре” (Create a calendar event). Technical identifiers such as `create_event` and `delete_event` remain stable.

The client decides which field to display in its confirmation UI. A string such as `icloud-mcp-hub-…__create_event` is Alice’s presentation of the identifier; the server cannot control that prompt or guarantee title support. Reconnect the plugin or start a new conversation after updating. If identifiers remain visible, Alice needs to support display titles. Destructive-operation hints and permission enforcement remain unchanged.
