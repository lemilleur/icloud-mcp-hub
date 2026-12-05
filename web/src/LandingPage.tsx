import {
  AddressBookIcon,
  CalendarBlankIcon,
  EnvelopeSimpleIcon,
  ShieldCheckIcon,
  ArrowUpRightIcon,
} from "@phosphor-icons/react";
import alicePluginsImage from "./generated/alice-open-plugins.webp";
import type { Language } from "./i18n";

export function LandingPage({
  lang,
  signedIn,
}: {
  lang: Language;
  signedIn: boolean;
}) {
  const en = lang === "en";
  const guide = en ? "/en/help/alice" : "/help/alice";
  const faqs = en
    ? [
        [
          "Is this a skill for a Yandex smart speaker?",
          "This is an MCP plugin for Alice AI in the Act mode. It is added in the Plugins section, rather than the voice skill catalog for smart speakers.",
        ],
        [
          "What do I need to connect?",
          "An Apple Account with two-factor authentication, an app-specific password and access to the Plugins section in Alice AI. Create a Hub account, connect Apple, choose services and issue your personal token.",
        ],
        [
          "Can my Apple login use Gmail or Outlook?",
          "Yes. Use your Apple Account login for calendars and contacts. Mail requires a separate iCloud Mail address. Gmail and Outlook mailboxes cannot be connected through this service.",
        ],
        [
          "Can Alice change or delete my data?",
          "Only if you enable the corresponding permissions. Reading, writing, sending mail and deleting are controlled separately in your account.",
        ],
        [
          "Who can access my data?",
          "The Hub server processes requests to iCloud. Data returned by a tool is sent to your connected AI service and is subject to its data policy. Apple app-specific passwords are stored encrypted; the server operator manages the encryption key.",
        ],
        [
          "How can I disconnect?",
          "Revoke your token in Hub to stop new requests. You can also disconnect Apple in your account and revoke the app-specific password on account.apple.com.",
        ],
        [
          "Does it work with other AI agents?",
          "Yes, with MCP clients that support Streamable HTTP and Authorization: Bearer. Your personal token and selected permissions apply to these connections too.",
        ],
      ]
    : [
        [
          "Это навык для колонки с Алисой?",
          "Это MCP-плагин для Алисы AI в режиме «Действуй!». Его добавляют в разделе «Плагины», а не в каталоге голосовых навыков для умных колонок.",
        ],
        [
          "Что понадобится для подключения?",
          "Аккаунт Apple с двухфакторной аутентификацией, отдельный пароль приложения и доступ к разделу «Плагины» в Алисе AI. Создайте аккаунт Hub, подключите Apple, выберите службы и получите личный токен.",
        ],
        [
          "Подойдёт логин Apple на Gmail или Outlook?",
          "Да. Для календарей и контактов используйте свой логин Apple Account. Для почты нужен отдельный адрес ящика iCloud Mail. Почту Gmail, Outlook и других внешних провайдеров этот сервис не подключает.",
        ],
        [
          "Алиса сможет менять и удалять данные?",
          "Только если вы включите соответствующие разрешения. Чтение, изменение, отправка писем и удаление настраиваются отдельно в личном кабинете.",
        ],
        [
          "Кто получает доступ к моим данным?",
          "Сервер Hub обрабатывает запросы к iCloud. Данные, которые возвращает инструмент, передаются подключённому AI-сервису и обрабатываются по его правилам. Пароль приложения Apple хранится в зашифрованном виде; ключом управляет оператор сервера.",
        ],
        [
          "Как отключить доступ?",
          "Отзовите токен в Hub, чтобы остановить новые запросы. Также можно отключить Apple в кабинете и отозвать пароль приложения на account.apple.com.",
        ],
        [
          "Можно подключить другого AI-агента?",
          "Да, если он поддерживает MCP с транспортом Streamable HTTP и заголовком Authorization: Bearer. Для него также действуют ваш личный токен и выбранные разрешения.",
        ],
      ];
  return (
    <main id="main" className="landing">
      <section className="landing-hero">
        <div className="landing-hero-copy">
          <p className="landing-kicker">
            {en ? "iCloud plugin for Alice AI" : "Плагин iCloud для Алисы AI"}
          </p>
          <h1>
            {en ? (
              <>
                Your iCloud.
                <br />
                <span>Meet Alice AI.</span>
              </>
            ) : (
              <>
                Ваш iCloud.
                <br />
                <span>Теперь в Алисе AI.</span>
              </>
            )}
          </h1>
          <p className="landing-lead">
            {en
              ? "Your calendars, contacts and mail in one conversation. You choose what your assistant can access."
              : "Календари, контакты и почта в одном разговоре. Вы выбираете, что доступно помощнику."}
          </p>
          <div className="landing-actions">
            <a
              className="button primary"
              href={signedIn ? "/overview" : "/register"}
            >
              {en
                ? signedIn
                  ? "Open your account"
                  : "Connect iCloud"
                : signedIn
                  ? "В личный кабинет"
                  : "Подключить iCloud"}
            </a>
            <a href={guide}>
              {en ? "Setup guide" : "Как подключить"}
              <ArrowUpRightIcon size={17} aria-hidden="true" />
            </a>
          </div>
        </div>
        <figure className="landing-visual">
          <img
            src={alicePluginsImage}
            width={1755}
            height={896}
            fetchPriority="high"
            alt={
              en
                ? "Alice AI: Act, Plugins and the button for adding your own plugin"
                : "Алиса AI: режим «Действуй!», раздел «Плагины» и кнопка добавления своего плагина"
            }
          />
          <figcaption>
            {en
              ? "Add your iCloud plugin in Alice AI."
              : "Добавьте свой iCloud в разделе «Плагины»."}
          </figcaption>
        </figure>
      </section>

      <section
        className="landing-capabilities"
        aria-labelledby="capabilities-title"
      >
        <div className="landing-section-heading">
          <h2 id="capabilities-title">
            {en
              ? "Everyday tasks. With your iCloud."
              : "Привычные дела. С вашим iCloud."}
          </h2>
          <p>
            {en
              ? "Ask in your own words. Each action follows the permissions you set in Hub."
              : "Просите своими словами. Каждое действие ограничено разрешениями, которые вы задали в Hub."}
          </p>
        </div>
        <div className="landing-services">
          <article>
            <CalendarBlankIcon size={34} aria-hidden="true" />
            <h3>{en ? "iCloud calendars" : "Календарь iCloud"}</h3>
            <p>
              {en
                ? "Find meetings, view events and create new plans."
                : "Посмотрите встречи, найдите событие и добавьте новые планы."}
            </p>
            <blockquote>
              {en
                ? "“Show my iCloud events for tomorrow.”"
                : "«Покажи мои встречи в iCloud на завтра»."}
            </blockquote>
          </article>
          <article>
            <AddressBookIcon size={34} aria-hidden="true" />
            <h3>{en ? "iCloud contacts" : "Контакты iCloud"}</h3>
            <p>
              {en
                ? "Find a person, phone number or email address in your address book."
                : "Найдите человека, номер телефона или email в своей адресной книге."}
            </p>
            <blockquote>
              {en
                ? "“Find Alex in my iCloud contacts.”"
                : "«Найди Александра в моих контактах iCloud»."}
            </blockquote>
          </article>
          <article>
            <EnvelopeSimpleIcon size={34} aria-hidden="true" />
            <h3>iCloud Mail</h3>
            <p>
              {en
                ? "Read messages, find emails and send replies when permitted."
                : "Читайте письма, находите переписку и отправляйте ответы с разрешением на отправку."}
            </p>
            <blockquote>
              {en
                ? "“Show unread emails in iCloud Mail.”"
                : "«Покажи непрочитанные письма в iCloud Mail»."}
            </blockquote>
          </article>
        </div>
      </section>

      <section className="landing-access" aria-labelledby="access-title">
        <ShieldCheckIcon size={54} aria-hidden="true" />
        <div>
          <h2 id="access-title">
            {en
              ? "Your data. Your permissions."
              : "Ваши данные. Ваши разрешения."}
          </h2>
          <p>
            {en
              ? "Connect with an Apple app-specific password. Give the agent your Hub token, choose the available services and control writing and deleting separately."
              : "Подключайтесь с отдельным паролем приложения Apple. Агенту передавайте токен Hub, выбирайте доступные службы и отдельно разрешайте изменение и удаление."}
          </p>
          <a href="#questions">
            {en ? "How access works" : "Как устроен доступ"}
          </a>
        </div>
      </section>

      <section className="landing-connect" aria-labelledby="connect-title">
        <div>
          <h2 id="connect-title">
            {en
              ? "From iCloud to your assistant."
              : "От iCloud к вашему помощнику."}
          </h2>
          <p>
            {en
              ? "One account, your own token and the exact settings for Alice AI."
              : "Один аккаунт, ваш личный токен и готовые настройки для Алисы AI."}
          </p>
          <a className="button secondary" href={guide}>
            {en ? "Follow the screenshot guide" : "Инструкция со скриншотами"}
          </a>
        </div>
        <ol>
          <li>
            <strong>{en ? "Connect Apple" : "Подключите Apple"}</strong>
            <span>
              {en ? (
                "Use an app-specific password from account.apple.com."
              ) : (
                <>
                  Создайте пароль приложения на{" "}
                  <a
                    href="https://account.apple.com"
                    target="_blank"
                    rel="noreferrer"
                  >
                    account.apple.com
                  </a>
                  .
                </>
              )}
            </span>
          </li>
          <li>
            <strong>{en ? "Choose permissions" : "Выберите разрешения"}</strong>
            <span>
              {en
                ? "Enable the services you need and create a personal token."
                : "Включите нужные службы и создайте персональный токен."}
            </span>
          </li>
          <li>
            <strong>
              {en ? "Add your Alice AI plugin" : "Добавьте плагин в Алису AI"}
            </strong>
            <span>
              {en
                ? "Enter the server address and your token in the plugin settings."
                : "Укажите адрес сервера и токен в настройках плагина."}
            </span>
          </li>
        </ol>
      </section>

      <section
        className="landing-faq"
        id="questions"
        aria-labelledby="questions-title"
      >
        <h2 id="questions-title">
          {en ? "Before you connect" : "Перед подключением"}
        </h2>
        <div>
          {faqs.map(([question, answer]) => (
            <details key={question}>
              <summary>{question}</summary>
              <p>{answer}</p>
            </details>
          ))}
        </div>
      </section>
      <aside className="landing-independent">
        <p>
          {en
            ? "iCloud MCP Hub is an independent WebCreww project. It is not an official Apple or Yandex product. Your AI service determines the availability of plugins."
            : "iCloud MCP Hub создан WebCreww. Это независимый проект, не официальный продукт Apple или Яндекса. Доступность плагинов определяется условиями вашего AI-сервиса."}
        </p>
        <a
          href="https://github.com/lemilleur/icloud-mcp-hub"
          target="_blank"
          rel="noreferrer"
        >
          {en ? "Source code on GitHub" : "Открытый код на GitHub"}
        </a>
      </aside>
    </main>
  );
}
