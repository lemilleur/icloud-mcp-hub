export const publicPaths = [
  "/",
  "/help/alice",
  "/en/",
  "/en/help/alice",
] as const;
export const isPublicPath = (path: string) =>
  publicPaths.some((value) => value === path);
export const publicOriginPlaceholder = "https://hub-public-origin.invalid";

export function pageMetadata(path: string) {
  const en = path.startsWith("/en/");
  const guide = path.endsWith("/help/alice");
  const indexable = isPublicPath(path);
  const privateTitles: Record<string, string> = {
    "/login": "Вход",
    "/register": "Регистрация",
    "/overview": "Личный кабинет",
    "/connection": "Аккаунт Apple",
    "/services": "Функции",
    "/agent": "Подключение агента",
    "/settings": "Настройки",
  };
  return {
    indexable,
    language: en ? "en" : "ru",
    title: indexable
      ? en
        ? guide
          ? "Connect iCloud to Alice AI: setup guide | iCloud MCP Hub"
          : "iCloud for Alice AI: calendars, contacts and mail | iCloud MCP Hub"
        : guide
          ? "Как подключить iCloud к Алисе AI: инструкция со скриншотами"
          : "iCloud для Алисы AI: календарь, контакты и почта | iCloud MCP Hub"
      : `${privateTitles[path] ?? "Личный кабинет"} | iCloud MCP Hub`,
    description: en
      ? guide
        ? "Add your iCloud plugin to Alice AI with a step-by-step guide, screenshots and the exact authorization settings."
        : "Connect iCloud calendars, contacts and mail to Alice AI. Choose permissions, create a personal token and add your plugin."
      : guide
        ? "Подключение iCloud к Алисе AI по шагам: пароль приложения Apple, личный токен, адрес MCP-сервера и настройка Authorization со скриншотами."
        : "Подключите календарь iCloud, контакты и почту к Алисе AI. Плагин с личным токеном, выбором разрешений и пошаговой инструкцией.",
    alternateRu: guide ? "/help/alice" : "/",
    alternateEn: guide ? "/en/help/alice" : "/en/",
  };
}

export function updatePageMetadata(path: string) {
  const meta = pageMetadata(path);
  document.title = meta.title;
  const set = (name: string, content: string) => {
    let element = document.querySelector<HTMLMetaElement>(
      `meta[name="${name}"]`,
    );
    if (!element) {
      element = document.createElement("meta");
      element.name = name;
      document.head.append(element);
    }
    element.content = content;
  };
  set("description", meta.description);
  set("robots", meta.indexable ? "index, follow" : "noindex, nofollow");
}
