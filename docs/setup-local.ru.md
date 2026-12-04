# Локальное подключение stdio

[English](setup-local.md) · [Русский](setup-local.ru.md) · [На главную](../README.ru.md)

Установите Node.js 22.13+ и соберите проект:

```bash
git clone https://github.com/lemilleur/icloud-mcp-hub.git
cd icloud-mcp-hub
npm ci
npm run build
```

В агенте с поддержкой stdio укажите абсолютный путь. Если клиент умеет защищённо хранить секреты, задайте Apple-пароль через его настройки:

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

В Windows путь может выглядеть как `C:/projects/icloud-mcp-hub/dist/index.js`. Сервер читает переменные окружения, а не `.env` автоматически. Для stdio не нужны HTTPS и MCP-токен.

**Локальные значения отличаются от серверных:** без `ICLOUD_READ_ONLY=true` отправка писем и изменения почты, календарей и контактов разрешены. При необходимости задайте `false` для `ICLOUD_ALLOW_SEND`, `ICLOUD_ALLOW_MAIL_WRITE`, `ICLOUD_ALLOW_CALENDAR_WRITE`, `ICLOUD_ALLOW_CONTACTS_WRITE`. Удаление (`ICLOUD_ALLOW_DELETE`) и окончательное удаление писем (`ICLOUD_ALLOW_EXPUNGE`) по умолчанию выключены. Read-only перекрывает все разрешения записи.

`ICLOUD_SERVICES` принимает `mail`, `calendar`, `contacts`. `ICLOUD_TIMEZONE` — часовой пояс IANA. Локальные почтовые вложения читаются с компьютера агента; ограничьте каталог через `ICLOUD_ATTACHMENT_ROOT`. В серверном режиме файловые вложения запрещены. DAV-запросы в обоих режимах разрешены только на доверенные HTTPS-адреса Apple.

Начните с `list_calendars` или `list_contacts`. Для пароля приложения нужна двухфакторная аутентификация Apple; отозвать его можно на [account.apple.com](https://account.apple.com). Не публикуйте конфигурации с настоящими секретами.
