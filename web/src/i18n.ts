export const copy = {
  ru: {
    overview: "Обзор",
    connection: "Аккаунт Apple",
    services: "Функции",
    agent: "Подключение агента",
    settings: "Настройки",
    calendar: "Календари",
    contacts: "Контакты",
    mail: "Почта",
    mailOnly:
      "Поддерживается только iCloud Mail. Почту Gmail, Outlook/live.ru и других внешних провайдеров через этот сервер подключить нельзя, даже если этот адрес — ваш логин Apple.",
    mailEmail: "Адрес почты iCloud",
    mailEmailHint:
      "Адрес самого ящика iCloud: например, name@icloud.com, @me.com или @mac.com. Он может отличаться от логина Apple. Пароль приложения — от того же Apple-аккаунта.",
    checkResults: "Результат проверки служб",
    partialConnection:
      "Подключены не все возможности. Проверьте результат ниже.",
    smtpReady: "Отправка писем: подключена",
    smtpUnavailable:
      "Чтение почты работает, но отправка пока недоступна. Откройте «Аккаунт Apple» и повторите проверку подключения.",
    checkErrors: {
      AUTH_FAILED:
        "Служба отклонила вход. Проверьте адрес и пароль приложения; для почты нужен адрес ящика iCloud.",
      NETWORK_ERROR:
        "Не удалось подключиться к Apple. Попробуйте ещё раз позже.",
      CONNECTION_ERROR:
        "Проверка службы не прошла. Проверьте настройки и повторите подключение.",
    } as Record<string, string>,
    help: "Помощь",
    logout: "Выйти",
    cancel: "Отмена",
    close: "Закрыть",
    save: "Сохранить",
    saved: "Изменения сохранены",
    saving: "Сохранение…",
    brand: "iCloud MCP Hub",
    footer: "Независимый проект WebCreww",
    privacy: "Доступ агента можно отключить в кабинете.",
    loginTitle: "Ваш iCloud.\nВаш AI-агент.",
    loginSubtitle:
      "Календари, контакты и почта — вместе\nс помощником, которого вы выбрали.",
    login: "Войти",
    register: "Создать аккаунт",
    name: "Имя",
    email: "Электронная почта",
    password: "Пароль",
    passwordHint: "Не менее 12 символов",
    confirmPassword: "Повторите пароль",
    noAccount: "Ещё нет аккаунта?",
    hasAccount: "Уже зарегистрированы?",
    welcome: "Вход в iCloud MCP Hub",
    createTitle: "Создайте свой аккаунт",
    accountHint: "Это аккаунт Hub. Apple Account подключается после входа.",
    showPassword: "Показать пароль",
    hidePassword: "Скрыть пароль",
    mismatch: "Пароли не совпадают",
    pleaseWait: "Пожалуйста, подождите…",
    overviewTitle: "Ваш iCloud и AI-агент",
    overviewIntro:
      "Подключите iCloud один раз. Вы решаете, к каким данным и действиям получит доступ ваш агент.",
    yourConnection: "Ваше подключение",
    connectApple: "Подключить Apple Account",
    connected: "Подключено",
    notConnected: "Не подключено",
    manageConnection: "Управлять подключением",
    oneConnection: "Одно подключение. Ваши правила.",
    setupTitle: "Начните с трёх простых шагов",
    setupDone: "Можно подключать агента",
    step1: "Подключите Apple Account",
    step1Sub: "Используйте отдельный пароль приложения.",
    step2: "Выберите доступные функции",
    step2Sub: "Чтение, изменение и удаление — отдельно.",
    step3: "Создайте персональный токен",
    step3Sub: "Добавьте адрес сервера и токен в своего агента.",
    chooseServices: "Ваши приложения iCloud",
    servicesIntro: "Только нужные службы. Только разрешённые действия.",
    calendarIntro: "События, встречи и приглашения.",
    contactsIntro: "Люди и контакты, которые важны.",
    mailIntro: "Письма и папки под рукой.",
    configure: "Настроить доступ",
    readOnly: "Только чтение",
    readWrite: "Изменения разрешены",
    disabled: "Доступ выключен",
    activity: "Последние действия",
    noActivity: "Действий пока нет.",
    accountActivity: "Действие в аккаунте",
    viewAgent: "Подключить агента",
    connectionTitle: "Подключение Apple Account",
    connectionIntro:
      "Добавьте аккаунт iCloud, чтобы открыть выбранные службы своему AI-агенту.",
    appleEmail: "Логин Apple Account",
    appleEmailHint:
      "Email, который вы используете для входа в Apple. Он может отличаться от адреса почты iCloud.",
    connectionScreenshotHelp: "Как заполнить подключение Apple Account",
    connectionScreenshotHint:
      "В поле 1 укажите логин Apple, в поле 2 — адрес самого ящика iCloud, если подключаете почту. Выберите нужные службы, введите пароль приложения и нажмите «Проверить и подключить».",
    connectionScreenshotCaption:
      "1 — логин Apple Account. 2 — адрес почты iCloud; поле появляется при выборе «Почта».",
    appPassword: "Пароль приложения",
    appPasswordHint:
      "В формате abcd-efgh-ijkl-mnop. Основной пароль Apple не подходит.",
    selectCheck: "Какие службы подключить",
    timezone: "Часовой пояс",
    commonTimezones: "Часто используемые",
    otherTimezones: "Другие часовые пояса",
    connect: "Проверить и подключить",
    checking: "Проверяем подключение…",
    checkingHint:
      "Проверяем выбранные службы Apple. Это может занять до минуты.",
    replace: "Обновить подключение",
    connectionNote:
      "Обновление подключения отключит текущий MCP-токен и сбросит права записи. После проверки создайте новый токен.",
    passwordGuide: "Где взять пароль приложения?",
    showScreenshots: "Показать шаги со скриншотами",
    guide1Start: "Откройте",
    guide1End: "и войдите в свой Apple Account.",
    guide2:
      "В меню слева откройте «Вход и безопасность», затем нажмите карточку «Пароли приложений».",
    guide3: "Нажмите «+» (или «Создать пароль приложения») и задайте название:",
    guide3After:
      "Подтвердите создание. Выданный пароль вставьте в поле «Пароль приложения» при подключении Apple Account.",
    openApple: "Открыть настройки Apple Account",
    securityNote:
      "Пароль хранится зашифрованным на сервере. Агенту передаётся только ваш MCP-токен.",
    disconnect: "Отключить Apple Account",
    disconnectTitle: "Отключить аккаунт?",
    disconnectText:
      "Apple-пароль будет удалён, а текущий MCP-токен перестанет работать. Данные в iCloud сохранятся.",
    checkFailed: "Нет доступа",
    connectedOn: "Подключён",
    connectedNotice: "Аккаунт подключён. Теперь настройте функции.",
    servicesTitle: "Доступ к iCloud",
    permissionsIntro:
      "Разрешите помощнику только те действия, которые вам нужны. Изменения применяются и к уже выданному токену.",
    access: "Доступ к службе",
    accessHint: "Разрешить чтение данных",
    writeCalendar: "Создание и изменение событий",
    writeContacts: "Создание и изменение контактов",
    writeMail: "Черновики, папки и перемещение",
    sendMail: "Отправка писем",
    deleteCalendar: "Удаление событий",
    deleteContacts: "Удаление контактов",
    deleteMail: "Перемещение в корзину",
    deleteHint: "Включайте, только если это необходимо",
    notVerified:
      "Откройте раздел «Аккаунт Apple» и проверьте подключение этой службы.",
    atLeastOne: "Выберите хотя бы одну службу",
    permissionNote:
      "Удаление разрешается отдельно для каждой службы. Безвозвратное удаление писем здесь недоступно.",
    connectedRequired: "Сначала подключите Apple Account",
    connectedRequiredSub:
      "После проверки аккаунта здесь появятся настройки доступа.",
    agentTitle: "Подключение AI-агента",
    agentIntro:
      "Добавьте сервер в настройки MCP вашего помощника. Для подключения нужны адрес и персональный токен.",
    serverAddress: "Адрес MCP-сервера",
    personalToken: "Персональный токен",
    tokenMissing: "Токен ещё не создан",
    tokenHint: "Токен показывается только один раз. Храните его как пароль.",
    createToken: "Создать токен",
    rotateToken: "Перевыпустить токен",
    revokeToken: "Отозвать токен",
    copy: "Скопировать",
    copyName: "Скопировать название",
    copied: "Скопировано",
    configTitle: "Конфигурация для агента",
    httpHeaderTitle: "Готовый HTTP-заголовок для других клиентов",
    headerName: "Имя HTTP-заголовка",
    headerValue: "Значение заголовка",
    headerHint:
      "Между Bearer и токеном — один пробел, без кавычек. Вместо YOUR_PERSONAL_TOKEN вставьте полный токен из кабинета. Его видимый префикс с точками не подходит. Если токен не сохранён, перевыпустите его и обновите во всех агентах.",
    copyHeaderValue: "Скопировать значение заголовка",
    headerIssuedHint:
      "Для клиента с готовым HTTP-заголовком скопируйте это значение целиком. В поле API-токена Алисы нужен только сам токен без Bearer: префикс добавит её шаблон.",
    aliceTitle: "Как подключить Алису AI: 5 шагов",
    aliceGuideLink: "Как подключить Алису AI",
    alicePublicTitle: "Как подключить Алису AI",
    aliceGetStarted: "Зарегистрироваться",
    aliceOpenDashboard: "Открыть мой кабинет",
    aliceScreenshotForm: "Пример: форма «Новый плагин» в Алисе AI",
    aliceScreenshotAuth:
      "Пример: «Дополнительно», API-токен и поле «Токен аккаунта»",
    aliceScreenshotZoom: "Открыть скриншот крупнее",
    appleScreenshotSettings:
      "Apple Account → «Вход и безопасность» → «Пароли приложений».",
    appleScreenshotCreate:
      "Нажмите синий «+», чтобы создать пароль приложения.",
    aliceStepToken: "Создайте токен в кабинете",
    aliceStepTokenHelp:
      "Войдите в кабинет. В разделе «Аккаунт Apple» подключите свой аккаунт, в «Функциях» включите нужные службы. Откройте «Подключение агента», нажмите «Создать токен» и скопируйте его. Сохраните токен: повторно посмотреть его нельзя.",
    aliceTokenAlready:
      "Если токен уже сохранён, используйте его. Пароль Apple, пароль приложения и короткий префикс токена с точками сюда не подходят.",
    aliceStepForm: "Откройте форму в Алисе",
    aliceStepFormHelp: "Откройте Алису AI и войдите в свой аккаунт Яндекса.",
    aliceNavigateAct: "Слева вверху нажмите «Действуй!» рядом с «Чат».",
    aliceNavigatePlugins:
      "В левом меню нажмите «Плагины». Вверху страницы должна быть выбрана вкладка «Плагины», а не «Навыки».",
    aliceNavigateAdd:
      "Нажмите «+» справа от поиска. В окне «Новый плагин» заполните поля по таблице ниже.",
    aliceAlreadyOnPlugins:
      "Если список плагинов уже открыт, нажмите «+» справа от поиска.",
    aliceScreenshotNavigation:
      "1 — «Действуй!», 2 — «Плагины», 3 — «+» справа от поиска.",
    openAlice: "Открыть Алису AI",
    aliceStepAdvanced: "Раскройте «Дополнительно»",
    aliceStepAdvancedHelp:
      "В «Способе авторизации» выберите «API-токен». Появятся поля заголовка и токена. Заполните их точно так, как указано ниже.",
    aliceStepPaste: "Вставьте свой токен в «Токен аккаунта»",
    aliceAccountToken: "Токен аккаунта",
    aliceAccountTokenValue:
      "Вставьте полную строку токена, скопированную на шаге 1.",
    aliceAccountTokenHint:
      "Только сам токен: без слова Bearer, без кавычек и без фигурных скобок. Не вставляйте сюда пароль Apple. Если поле не видно, прокрутите форму ниже — оно под «Шаблоном HTTP-заголовка».",
    aliceStepTest: "Нажмите «Создать» и проверьте",
    aliceStepTestHelp:
      "Включите созданный плагин iCloud MCP Hub для разговора с Алисой, если она предложит это сделать. Затем отправьте ей этот запрос:",
    aliceTestPrompt: "Покажи список моих календарей iCloud.",
    aliceTestHint:
      "Для этой проверки в разделе «Функции» на нашем сайте должны быть включены «Календари». Алиса должна показать список календарей именно из iCloud.",
    aliceIcon: "Иконка",
    aliceSkip: "Можно оставить пустым.",
    aliceOptionalPrompt: "Необязательно: пример текста для поля «Инструкция»",
    aliceTroubleshoot: "Если не получилось",
    aliceTroubleshootText:
      "При ошибке авторизации проверьте, что в «Токене аккаунта» стоит полный токен без Bearer, а в шаблоне — буквально Bearer {token}. Если токен потерян, перевыпустите его в кабинете: старый перестанет работать. Если Алиса не видит календари, проверьте подключение Apple, службу «Календари» и включён ли плагин в разговоре.",
    otherClients: "Другие MCP-клиенты: JSON и готовый HTTP-заголовок",
    aliceIntro:
      "Создайте плагин в Алисе и укажите адрес сервера и свой MCP-токен.",
    aliceName: "Название",
    aliceDescription: "Описание (обязательно)",
    aliceDescriptionValue:
      "Календари, контакты и почта iCloud: просмотр и создание событий, поиск контактов, чтение и отправка писем. Изменение и удаление — только с разрешёнными правами.",
    aliceInstruction: "Инструкция (необязательно)",
    aliceInstructionValue:
      "Работай с моими календарями, контактами и почтой iCloud через этот плагин. Изменяй данные только по моему явному поручению. Перед удалением запрашивай подтверждение. Учитывай часовой пояс и доступные разрешения.",
    aliceAdvanced: "Дополнительно → Способ авторизации",
    aliceProtocol: "Протокол подключения",
    aliceAuthMethod: "Способ авторизации",
    aliceAuthMethodValue: "API-токен",
    aliceHeaderTemplate: "Шаблон HTTP-заголовка",
    aliceTemplateHint:
      "В «Шаблон HTTP-заголовка» скопируйте буквально Bearer {token}: слово Bearer, один пробел и {token} с фигурными скобками. Здесь ничего заменять не нужно. Ваш личный токен вставляется в другое поле — «Токен аккаунта» ниже.",
    aliceImportant: "Важно: не пропустите Bearer",
    aliceTemplateWrong:
      "Оставить только {token} — ошибка: сервер не примет такой заголовок. В шаблоне должно быть Bearer {token}, а в поле «Токен аккаунта» — только ваш полный MCP-токен, без Bearer.",
    aliceScreenshotImportant:
      "Шаблон — Bearer {token}. MCP-токен вводится отдельно в поле ниже.",
    aliceFinish:
      "Выберите Streamable HTTP и API-токен, затем укажите имя и шаблон заголовка ниже. OAuth для этого сервера не используется. Иконка необязательна; при загрузке нужен PNG от 256 × 256 пикселей.",
    agentSecretsHint:
      "Личный токен нужен только в поле «Токен аккаунта». Не вставляйте его или пароль Apple в описание, инструкцию, адрес сервера или сообщения чата.",
    agentCheck:
      "Проверка подключения: попросите Алису «Покажи список моих календарей iCloud». Раздел «Функции» определяет, какие службы и действия будут доступны.",
    configHint:
      "Подходит для клиентов со Streamable HTTP и заголовком Authorization.",
    created: "Создан",
    lastUsed: "Последний запрос",
    neverUsed: "Ещё не использовался",
    tokenTitle: "Сохраните ваш токен.",
    tokenOnce:
      "Скопируйте и сохраните токен. После закрытия этого окна посмотреть его снова нельзя.",
    tokenPasteHint:
      "В Алисе вставьте эту строку в «Токен аккаунта», без слова Bearer. В «Шаблоне HTTP-заголовка» должно быть Bearer {token}.",
    tokenScreenshotHelp: "Куда вставить токен в Алисе",
    copiedConfig: "Скопировать конфигурацию",
    tokenSaved: "Я сохранил токен",
    rotateTitle: "Создать новый токен?",
    rotateText:
      "Текущий токен перестанет работать. Его потребуется заменить во всех подключённых агентах.",
    revokeTitle: "Отозвать токен?",
    revokeText:
      "Все агенты с этим токеном потеряют доступ к iCloud. Вы сможете создать новый в любое время.",
    tokenRevoked: "Токен отозван",
    tokenCreated: "Новый токен создан",
    aboutAccess: "Управление доступом",
    aboutAccessSub:
      "Меняйте разрешения в разделе «Функции» или отзовите токен, чтобы остановить новые запросы.",
    settingsTitle: "Настройки аккаунта",
    settingsIntro: "Ваш профиль, пароль и безопасность входа.",
    profile: "Личные данные",
    profileSub: "Аккаунт iCloud MCP Hub",
    passwordSection: "Изменить пароль",
    currentPassword: "Текущий пароль",
    newPassword: "Новый пароль",
    changePassword: "Изменить пароль",
    passwordChanged: "Пароль изменён. Войдите с новым паролем.",
    sessions: "Сеансы входа",
    logoutOthers: "Выйти на других устройствах",
    sessionsCleared: "Другие сеансы завершены",
    deleteAccount: "Удалить аккаунт Hub",
    deleteAccountTitle: "Удалить ваш аккаунт?",
    deleteAccountText:
      "Профиль, Apple-подключение и токены будут удалены без возможности восстановления. Данные в iCloud не изменятся.",
    deleteConfirm: "Удалить аккаунт",
    confirmPasswordLabel: "Подтвердите паролем Hub",
    helpTitle: "Помощь с подключением",
    helpText:
      "Подключите Apple Account, выберите функции и создайте токен. Передайте агенту только адрес MCP-сервера и токен — Apple-пароль ему не нужен.",
    docs: "Подробная инструкция",
    about: "Об iCloud MCP Hub",
    independent:
      "iCloud MCP Hub — независимый сервис WebCreww для работы с вашим iCloud через AI-агента.",
    events: {
      "account.created": "Аккаунт создан",
      "account.login": "Вход в аккаунт",
      "apple.connected": "Apple Account подключён",
      "apple.disconnected": "Apple Account отключён",
      "permissions.updated": "Разрешения обновлены",
      "token.created": "MCP-токен создан",
      "token.revoked": "MCP-токен отозван",
      "password.changed": "Пароль изменён",
    } as Record<string, string>,
    errors: {
      AUTH_REQUIRED: "Войдите в аккаунт, чтобы продолжить.",
      EMAIL_EXISTS: "Этот email уже зарегистрирован.",
      INVALID_LOGIN: "Неверный email или пароль.",
      INVALID_INPUT: "Проверьте заполненные поля и повторите действие.",
      WRONG_PASSWORD: "Неверный текущий пароль.",
      TOO_MANY_REQUESTS:
        "Слишком много попыток. Подождите немного и повторите.",
      APPLE_CONNECTION_FAILED:
        "Не удалось подключиться к выбранным службам. Проверьте логин, пароль приложения и включённые службы iCloud.",
      CHECK_IN_PROGRESS: "Проверка уже выполняется. Подождите её завершения.",
      CONNECT_APPLE_FIRST: "Сначала подключите Apple Account.",
      SERVICE_NOT_VERIFIED: "Сначала проверьте выбранные службы Apple.",
      SMTP_NOT_VERIFIED:
        "Чтобы включить отправку писем, повторите проверку подключения в разделе «Аккаунт Apple».",
      INVALID_CSRF: "Обновите страницу и повторите действие.",
      INVALID_ORIGIN:
        "Не удалось отправить запрос. Откройте сайт заново и повторите действие.",
      INTERNAL_ERROR: "Не удалось выполнить запрос. Повторите чуть позже.",
      NETWORK: "Не удалось связаться с сервером. Проверьте подключение.",
    } as Record<string, string>,
  },
  en: {
    overview: "Overview",
    connection: "Apple Account",
    services: "Features",
    agent: "Connect an agent",
    settings: "Settings",
    calendar: "Calendars",
    contacts: "Contacts",
    mail: "Mail",
    mailOnly:
      "Only iCloud Mail is supported. Gmail, Outlook/live.ru and other external mail providers cannot be connected through this server, even when that address is your Apple login.",
    mailEmail: "iCloud Mail address",
    mailEmailHint:
      "Your actual iCloud mailbox, for example name@icloud.com, @me.com or @mac.com. It may differ from your Apple login. Use an app password from the same Apple Account.",
    checkResults: "Service connection results",
    partialConnection:
      "Some capabilities could not be connected. Check the results below.",
    smtpReady: "Sending mail: connected",
    smtpUnavailable:
      "Reading mail works, but sending is not available yet. Open Apple Account and check the connection again.",
    checkErrors: {
      AUTH_FAILED:
        "The service rejected sign-in. Check the address and app password; mail requires your iCloud mailbox address.",
      NETWORK_ERROR: "Could not connect to Apple. Please try again later.",
      CONNECTION_ERROR:
        "The service check failed. Check your settings and try connecting again.",
    } as Record<string, string>,
    help: "Help",
    logout: "Sign out",
    cancel: "Cancel",
    close: "Close",
    save: "Save changes",
    saved: "Changes saved",
    saving: "Saving…",
    brand: "iCloud MCP Hub",
    footer: "An independent project by WebCreww",
    privacy: "You can disconnect your agent in the dashboard.",
    loginTitle: "Your iCloud.\nYour AI agent.",
    loginSubtitle:
      "Calendars, contacts and mail — together\nwith the assistant you choose.",
    login: "Sign in",
    register: "Create an account",
    name: "Name",
    email: "Email address",
    password: "Password",
    passwordHint: "At least 12 characters",
    confirmPassword: "Confirm password",
    noAccount: "New here?",
    hasAccount: "Already have an account?",
    welcome: "Sign in to iCloud MCP Hub",
    createTitle: "Create your account",
    accountHint:
      "This is your Hub account. Connect your Apple Account after signing in.",
    showPassword: "Show password",
    hidePassword: "Hide password",
    mismatch: "Passwords do not match",
    pleaseWait: "Please wait…",
    overviewTitle: "Your iCloud and AI agent",
    overviewIntro:
      "Connect iCloud once. Choose exactly which data and actions your agent can access.",
    yourConnection: "Your connection",
    connectApple: "Connect Apple Account",
    connected: "Connected",
    notConnected: "Not connected",
    manageConnection: "Manage connection",
    oneConnection: "One connection. Your rules.",
    setupTitle: "Three simple steps to get started",
    setupDone: "Ready for your agent",
    step1: "Connect your Apple Account",
    step1Sub: "Use a dedicated app-specific password.",
    step2: "Choose your features",
    step2Sub: "Control reading, editing and deletion separately.",
    step3: "Create a personal token",
    step3Sub: "Add the server address and token to your agent.",
    chooseServices: "Your iCloud apps",
    servicesIntro: "Only the services you need. Only the actions you allow.",
    calendarIntro: "Events, meetings and invitations.",
    contactsIntro: "The people and details that matter.",
    mailIntro: "Messages and folders within reach.",
    configure: "Manage access",
    readOnly: "Read only",
    readWrite: "Editing enabled",
    disabled: "Access disabled",
    activity: "Recent activity",
    noActivity: "No activity yet.",
    accountActivity: "Account activity",
    viewAgent: "Connect an agent",
    connectionTitle: "Connect your Apple Account",
    connectionIntro:
      "Connect iCloud to make selected services available to your AI assistant.",
    appleEmail: "Apple Account login",
    appleEmailHint:
      "The email address you use to sign in to Apple. It may differ from your iCloud Mail address.",
    connectionScreenshotHelp: "How to fill in your Apple Account connection",
    connectionScreenshotHint:
      "Enter your Apple login in field 1. If connecting mail, enter your actual iCloud mailbox address in field 2. Select the services you need, enter an app-specific password and click Check and connect.",
    connectionScreenshotCaption:
      "1 — Apple Account login. 2 — iCloud Mail address; this field appears when Mail is selected.",
    appPassword: "App-specific password",
    appPasswordHint:
      "Format: abcd-efgh-ijkl-mnop. Your primary Apple password will not work.",
    selectCheck: "Services to connect",
    timezone: "Time zone",
    commonTimezones: "Common time zones",
    otherTimezones: "Other time zones",
    connect: "Verify and connect",
    checking: "Checking your connection…",
    checkingHint:
      "Verifying your selected Apple services. This may take up to a minute.",
    replace: "Update connection",
    connectionNote:
      "Updating the connection revokes your current MCP token and resets write permissions. Create a new token afterwards.",
    passwordGuide: "Where do I get an app password?",
    showScreenshots: "Show steps with screenshots",
    guide1Start: "Open",
    guide1End: "and sign in to your Apple Account.",
    guide2:
      "Open Sign-In and Security in the left menu, then choose App-Specific Passwords.",
    guide3: "Click + (or Generate an app-specific password) and set the name:",
    guide3After:
      "Confirm creation. Paste the generated password into App-specific password when connecting your Apple Account.",
    openApple: "Open Apple Account settings",
    securityNote:
      "Your password is encrypted on the server. Your agent only receives its MCP token.",
    disconnect: "Disconnect Apple Account",
    disconnectTitle: "Disconnect your account?",
    disconnectText:
      "Your saved Apple password will be deleted and your MCP token revoked. Your iCloud data stays intact.",
    checkFailed: "Unavailable",
    connectedOn: "Connected",
    connectedNotice: "Account connected. You can now choose your features.",
    servicesTitle: "iCloud access",
    permissionsIntro:
      "Give your assistant only the capabilities it needs. Changes also apply to your existing token.",
    access: "Service access",
    accessHint: "Allow reading data",
    writeCalendar: "Create and edit events",
    writeContacts: "Create and edit contacts",
    writeMail: "Drafts, folders and message moves",
    sendMail: "Send messages",
    deleteCalendar: "Delete events",
    deleteContacts: "Delete contacts",
    deleteMail: "Move messages to Trash",
    deleteHint: "Enable only when you need it",
    notVerified:
      "Open Apple Account in this dashboard and check the connection for this service.",
    atLeastOne: "Select at least one service",
    permissionNote:
      "Deletion is controlled separately for every service. Permanent email deletion is not available here.",
    connectedRequired: "Connect your Apple Account first",
    connectedRequiredSub:
      "Your access settings will appear after your account is verified.",
    agentTitle: "Connect your AI agent",
    agentIntro:
      "Add this server to your assistant’s MCP settings using the server address and your personal token.",
    serverAddress: "MCP server address",
    personalToken: "Personal token",
    tokenMissing: "No token created yet",
    tokenHint: "Your token is shown only once. Keep it safe, like a password.",
    createToken: "Create token",
    rotateToken: "Replace token",
    revokeToken: "Revoke token",
    copy: "Copy",
    copyName: "Copy name",
    copied: "Copied",
    configTitle: "Agent configuration",
    httpHeaderTitle: "Complete HTTP header for other clients",
    headerName: "Header name",
    headerValue: "Header value",
    headerHint:
      "Use one space between Bearer and the token, without quotes. Replace YOUR_PERSONAL_TOKEN with the full token from this dashboard. The masked display prefix will not work. If you did not save the token, replace it and update every connected agent.",
    copyHeaderValue: "Copy header value",
    headerIssuedHint:
      "Copy this complete value for clients accepting a ready-made HTTP header. Alice's API token field requires only the token without Bearer: its template adds the prefix.",
    aliceTitle: "Connect Alice AI in 5 steps",
    aliceGuideLink: "How to connect Alice AI",
    alicePublicTitle: "Connect Alice AI",
    aliceGetStarted: "Create an account",
    aliceOpenDashboard: "Open my dashboard",
    aliceScreenshotForm: "Example: Alice AI's New plugin form",
    aliceScreenshotAuth: "Example: Advanced, API token and Account token field",
    aliceScreenshotZoom: "Open the larger screenshot",
    appleScreenshotSettings:
      "Apple Account → Sign-In and Security → App-Specific Passwords.",
    appleScreenshotCreate:
      "Click the blue + to create an app-specific password.",
    aliceStepToken: "Create a token in your dashboard",
    aliceStepTokenHelp:
      "Sign in to your dashboard. Connect your account under Apple Account and enable the services you need under Features. Open Connect an agent, click Create token and copy it. Save the token: it cannot be displayed again.",
    aliceTokenAlready:
      "If you already saved your token, use it. Your Apple password, app password and the masked token prefix do not work here.",
    aliceStepForm: "Open Alice's plugin form",
    aliceStepFormHelp: "Open Alice AI and sign in to your Yandex account.",
    aliceNavigateAct:
      "At the top left, choose Act / Действуй! next to Chat / Чат.",
    aliceNavigatePlugins:
      "Choose Plugins / Плагины in the left menu. The top tab should also be Plugins / Плагины, rather than Skills / Навыки.",
    aliceNavigateAdd:
      "Click + beside Search / Поиск. Fill in New plugin / Новый плагин using the table below.",
    aliceAlreadyOnPlugins:
      "If the plugin list is already open, click + beside Search.",
    aliceScreenshotNavigation:
      "1 — Act / Действуй!, 2 — Plugins / Плагины, 3 — + beside Search.",
    openAlice: "Open Alice AI",
    aliceStepAdvanced: "Expand Advanced",
    aliceStepAdvancedHelp:
      "Choose API token as the authentication method. The header and token fields will appear. Fill them in exactly as shown below.",
    aliceStepPaste: "Paste your token into Account token",
    aliceAccountToken: "Account token",
    aliceAccountTokenValue: "Paste the complete token copied in step 1.",
    aliceAccountTokenHint:
      "Paste only the token: no Bearer, quotes or braces. Do not enter your Apple password. If you cannot see the field, scroll down in the form: it is below HTTP header template.",
    aliceStepTest: "Click Create and test",
    aliceStepTestHelp:
      "Enable the new iCloud MCP Hub plugin for the conversation if Alice offers that option. Then send this request:",
    aliceTestPrompt: "List my iCloud calendars.",
    aliceTestHint:
      "Enable Calendar under Features on this site for this test. Alice should show calendars specifically from iCloud.",
    aliceIcon: "Icon",
    aliceSkip: "You can leave this empty.",
    aliceOptionalPrompt: "Optional: example text for the Instruction field",
    aliceTroubleshoot: "If it does not work",
    aliceTroubleshootText:
      "For authentication errors, check that Account token contains the complete token without Bearer and the template contains the literal Bearer {token}. Replace a lost token in Hub; the old token will stop working. For missing calendars, check your Apple connection, the Calendar service and whether the plugin is enabled in the conversation.",
    otherClients: "Other MCP clients: JSON and complete HTTP header",
    aliceIntro:
      "Create a plugin in Alice and enter the server address and your MCP token.",
    aliceName: "Name",
    aliceDescription: "Description (required)",
    aliceDescriptionValue:
      "iCloud calendars, contacts and mail: view and create events, find contacts, read and send mail. Changes and deletion require enabled permissions.",
    aliceInstruction: "Instruction (optional)",
    aliceInstructionValue:
      "Use this plugin to work with my iCloud calendars, contacts and mail. Change data only when I explicitly ask. Ask for confirmation before deleting data. Respect my time zone and available permissions.",
    aliceAdvanced: "Advanced → Authentication method",
    aliceProtocol: "Connection protocol",
    aliceAuthMethod: "Authentication method",
    aliceAuthMethodValue: "API token",
    aliceHeaderTemplate: "HTTP header template",
    aliceTemplateHint:
      "Copy the literal Bearer {token} into HTTP header template: Bearer, one space and {token} with braces. Do not replace anything here. Your personal token belongs in a different field: Account token below.",
    aliceImportant: "Important: include Bearer",
    aliceTemplateWrong:
      "Using only {token} is incorrect: the server will reject that header. The template must contain Bearer {token}; Account token must contain only your full MCP token, without Bearer.",
    aliceScreenshotImportant:
      "Template: Bearer {token}. Enter your MCP token in the separate field below.",
    aliceFinish:
      "Select Streamable HTTP and API token, then enter the header name and template below. This server does not use OAuth. The icon is optional; uploads must be PNG, at least 256 × 256 pixels.",
    agentSecretsHint:
      "Your personal token belongs only in Account token. Do not put it or your Apple password in the description, instruction, server address or chat messages.",
    agentCheck:
      "Test the connection by asking Alice to list your iCloud calendars. Features settings determine which services and actions are available.",
    configHint:
      "For clients supporting Streamable HTTP and the Authorization header.",
    created: "Created",
    lastUsed: "Last request",
    neverUsed: "Not used yet",
    tokenTitle: "Save your token.",
    tokenOnce:
      "Copy and save your token. You cannot view it again after closing this window.",
    tokenPasteHint:
      "In Alice, paste this string into Account token without Bearer. HTTP header template must contain Bearer {token}.",
    tokenScreenshotHelp: "Where to paste your token in Alice",
    copiedConfig: "Copy configuration",
    tokenSaved: "I saved my token",
    rotateTitle: "Create a new token?",
    rotateText:
      "Your current token will stop working. Update it in every connected agent.",
    revokeTitle: "Revoke this token?",
    revokeText:
      "Agents using this token will lose access. You can create a new one at any time.",
    tokenRevoked: "Token revoked",
    tokenCreated: "New token created",
    aboutAccess: "Manage access",
    aboutAccessSub:
      "Change your permissions under Features, or revoke the token to stop new requests.",
    settingsTitle: "Account settings",
    settingsIntro: "Your profile, password and sign-in security.",
    profile: "Personal information",
    profileSub: "Your iCloud MCP Hub account",
    passwordSection: "Change password",
    currentPassword: "Current password",
    newPassword: "New password",
    changePassword: "Change password",
    passwordChanged: "Password changed. Sign in with your new password.",
    sessions: "Sign-in sessions",
    logoutOthers: "Sign out other devices",
    sessionsCleared: "Other sessions signed out",
    deleteAccount: "Delete Hub account",
    deleteAccountTitle: "Delete your account?",
    deleteAccountText:
      "Your profile, Apple connection and tokens will be permanently removed. Your iCloud data will not change.",
    deleteConfirm: "Delete account",
    confirmPasswordLabel: "Confirm with your Hub password",
    helpTitle: "Connection help",
    helpText:
      "Connect your Apple Account, choose features and create a token. Your agent only needs the MCP address and token, never your Apple password.",
    docs: "Detailed connection guide",
    about: "About iCloud MCP Hub",
    independent:
      "iCloud MCP Hub is an independent service by WebCreww connecting your iCloud to an AI assistant.",
    events: {
      "account.created": "Account created",
      "account.login": "Signed in",
      "apple.connected": "Apple Account connected",
      "apple.disconnected": "Apple Account disconnected",
      "permissions.updated": "Permissions updated",
      "token.created": "MCP token created",
      "token.revoked": "MCP token revoked",
      "password.changed": "Password changed",
    } as Record<string, string>,
    errors: {
      AUTH_REQUIRED: "Sign in to continue.",
      EMAIL_EXISTS: "This email is already registered.",
      INVALID_LOGIN: "Incorrect email or password.",
      INVALID_INPUT: "Check the form fields and try again.",
      WRONG_PASSWORD: "Incorrect current password.",
      TOO_MANY_REQUESTS: "Too many attempts. Wait a moment and try again.",
      APPLE_CONNECTION_FAILED:
        "Could not connect to the selected services. Check your login, app password and enabled iCloud services.",
      CHECK_IN_PROGRESS: "A connection check is already running.",
      CONNECT_APPLE_FIRST: "Connect your Apple Account first.",
      SERVICE_NOT_VERIFIED: "Verify the selected Apple services first.",
      SMTP_NOT_VERIFIED:
        "To enable sending mail, check the connection again under Apple Account.",
      INVALID_CSRF: "Refresh the page and try again.",
      INVALID_ORIGIN:
        "Could not send the request. Reopen the website and try again.",
      INTERNAL_ERROR: "The request failed. Please try again later.",
      NETWORK: "Could not reach the server. Check your connection.",
    } as Record<string, string>,
  },
};
export type Language = keyof typeof copy;
export type Text = typeof copy.ru;
