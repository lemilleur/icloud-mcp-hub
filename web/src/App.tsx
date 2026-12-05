import {
  useEffect,
  useId,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type FormEvent,
  type ReactNode,
  type AnchorHTMLAttributes,
} from "react";
import {
  CloudIcon,
  CalendarBlankIcon,
  AddressBookIcon,
  EnvelopeSimpleIcon,
  CheckCircleIcon,
  CheckIcon,
  CopyIcon,
  EyeIcon,
  EyeSlashIcon,
  KeyIcon,
  ShieldCheckIcon,
  SignOutIcon,
  QuestionIcon,
  XIcon,
  GearSixIcon,
  SpinnerGapIcon,
  LockSimpleIcon,
} from "@phosphor-icons/react";
import {
  api,
  ApiFailure,
  emptyPermissions,
  type Dashboard,
  type Connection,
  type Service,
  type PermissionKey,
  type Permissions,
} from "./api";
import { copy, type Language, type Text } from "./i18n";
import aliceFormImage from "./generated/alice-new-plugin.webp";
import aliceOpenPluginsImage from "./generated/alice-open-plugins.webp";
import aliceBearerImportantImage from "./generated/alice-bearer-important.webp";
import applePasswordSettingsImage from "./generated/apple-app-password-settings.webp";
import applePasswordCreateImage from "./generated/apple-app-password-create.webp";
import hubAppleConnectionImage from "./generated/hub-apple-connection.webp";
import { LandingPage } from "./LandingPage";
import { isPublicPath, updatePageMetadata } from "./seo";

const serviceNames: Service[] = ["calendar", "contacts", "mail"];
const commonTimezones = [
  "Europe/Moscow",
  "Europe/London",
  "Europe/Berlin",
  "Asia/Dubai",
  "Asia/Tokyo",
  "America/New_York",
  "America/Los_Angeles",
  "UTC",
];
const availableTimezones =
  typeof Intl.supportedValuesOf === "function"
    ? Intl.supportedValuesOf("timeZone")
    : commonTimezones;
const icons = {
  calendar: CalendarBlankIcon,
  contacts: AddressBookIcon,
  mail: EnvelopeSimpleIcon,
};
const writeKeys: Record<Service, PermissionKey> = {
  calendar: "allowCalendarWrite",
  contacts: "allowContactsWrite",
  mail: "allowMailWrite",
};
const deleteKeys: Record<Service, PermissionKey> = {
  calendar: "allowCalendarDelete",
  contacts: "allowContactsDelete",
  mail: "allowMailDelete",
};
const tabs = [
  "overview",
  "connection",
  "services",
  "agent",
  "settings",
] as const;
type Page = (typeof tabs)[number];
type Go = (path: string) => void;
type Report = (error: unknown) => void;
interface Context {
  data: Dashboard;
  t: Text;
  lang: Language;
  go: Go;
  report: Report;
  refresh: () => Promise<void>;
  notify: (text: string) => void;
  mutate: (path: string, method: string, body?: unknown) => Promise<Dashboard>;
}

function Button({
  busy,
  variant = "primary",
  children,
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  busy?: boolean;
  variant?: "primary" | "secondary" | "text" | "danger";
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      {...props}
      disabled={props.disabled || busy}
      className={`button ${variant} ${className}`}
      aria-busy={busy || undefined}
    >
      {busy && <SpinnerGapIcon className="spin" size={18} aria-hidden="true" />}
      {children}
    </button>
  );
}
function Link({
  go,
  href = "/overview",
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & { go: Go }) {
  return (
    <a
      {...props}
      href={href}
      onClick={(event) => {
        if (
          !event.metaKey &&
          !event.ctrlKey &&
          !event.shiftKey &&
          event.button === 0
        ) {
          event.preventDefault();
          go(href);
        }
      }}
    >
      {children}
    </a>
  );
}
function ServiceIcon({
  service,
  large = false,
}: {
  service: Service;
  large?: boolean;
}) {
  const Icon = icons[service];
  return (
    <span className={`app-icon ${service} ${large ? "large" : ""}`}>
      <Icon size={large ? 32 : 26} weight="regular" aria-hidden="true" />
    </span>
  );
}
function Switch({
  label,
  hint,
  checked,
  onChange,
  disabled = false,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className={`switch-row ${disabled ? "is-disabled" : ""}`}>
      <span>
        <span id={id} className="switch-label">
          {label}
        </span>
        {hint && <span className="field-hint">{hint}</span>}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={id}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`switch ${checked ? "on" : ""}`}
      >
        <span />
      </button>
    </div>
  );
}
function Field({
  label,
  hint,
  children,
  id,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  id: string;
}) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      {children}
      {hint && (
        <p className="field-hint" id={`${id}-hint`}>
          {hint}
        </p>
      )}
    </div>
  );
}
function PasswordField({
  id,
  label,
  hint,
  t,
  value,
  onChange,
  minimum,
  autoComplete = "current-password",
}: {
  id: string;
  label: string;
  hint?: string;
  t: Text;
  value: string;
  onChange: (value: string) => void;
  minimum?: number;
  autoComplete?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Field id={id} label={label} hint={hint}>
      <div className="password-field">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          required
          minLength={minimum}
          maxLength={128}
          autoComplete={autoComplete}
          aria-describedby={hint ? `${id}-hint` : undefined}
        />
        <button
          type="button"
          onClick={() => setVisible(!visible)}
          aria-label={visible ? t.hidePassword : t.showPassword}
        >
          {visible ? <EyeSlashIcon size={21} /> : <EyeIcon size={21} />}
        </button>
      </div>
    </Field>
  );
}
function Modal({
  title,
  children,
  close,
  t,
  wide = false,
}: {
  title: string;
  children: ReactNode;
  close: () => void;
  t: Text;
  wide?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${wide ? "wide" : ""}`}
      aria-labelledby={id}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <header className="modal-header">
        <h2 id={id}>{title}</h2>
        <button
          type="button"
          className="close-button"
          onClick={close}
          aria-label={t.close}
        >
          <XIcon size={20} aria-hidden="true" />
        </button>
      </header>
      <div
        className="modal-body"
        role="region"
        aria-labelledby={id}
        tabIndex={0}
      >
        {children}
      </div>
    </dialog>
  );
}
function CopyButton({
  value,
  t,
  report,
  label,
}: {
  value: string;
  t: Text;
  report: Report;
  label?: string;
}) {
  const [copied, setCopied] = useState(false);
  return (
    <Button
      variant="secondary"
      className="copy-button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch (error) {
          report(error);
        }
      }}
    >
      <span aria-hidden="true">
        {copied ? <CheckIcon size={18} /> : <CopyIcon size={18} />}
      </span>
      {copied ? t.copied : (label ?? t.copy)}
    </Button>
  );
}
function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="page-heading">
      <h1>{title}</h1>
      {subtitle && <p>{subtitle}</p>}
    </div>
  );
}
function Empty({ t, go }: { t: Text; go: Go }) {
  return (
    <div className="empty-state">
      <span className="empty-icon">
        <CloudIcon size={45} />
      </span>
      <h2>{t.connectedRequired}</h2>
      <p>{t.connectedRequiredSub}</p>
      <Button onClick={() => go("/connection")}>{t.connectApple}</Button>
    </div>
  );
}

function CheckResults({
  statuses,
  t,
}: {
  statuses: Connection["statuses"];
  t: Text;
}) {
  return (
    <section className="check-results" aria-live="polite">
      <h3>{t.checkResults}</h3>
      {serviceNames
        .filter((service) => statuses[service])
        .map((service) => {
          const status = statuses[service]!;
          return (
            <div className="check-result" key={service}>
              <strong>{t[service]}</strong>
              <span
                className={
                  status.state === "connected" ? "check-success" : "check-error"
                }
              >
                {status.state === "connected"
                  ? t.connected
                  : (t.checkErrors[status.code ?? "CONNECTION_ERROR"] ??
                    t.checkFailed)}
              </span>
              {service === "mail" && status.smtpState && (
                <span
                  className={
                    status.smtpState === "connected"
                      ? "check-success"
                      : "check-error"
                  }
                >
                  {status.smtpState === "connected"
                    ? t.smtpReady
                    : `${t.smtpUnavailable} ${t.checkErrors[status.smtpCode ?? "CONNECTION_ERROR"] ?? ""}`}
                </span>
              )}
            </div>
          );
        })}
    </section>
  );
}

export function App({
  initialPath = window.location.pathname,
  initialOrigin = window.location.origin,
}: { initialPath?: string; initialOrigin?: string } = {}) {
  const [lang, setLang] = useState<Language>(() =>
    isPublicPath(initialPath)
      ? initialPath.startsWith("/en/")
        ? "en"
        : "ru"
      : localStorage.getItem("hub-language") === "en"
        ? "en"
        : "ru",
  );
  const [data, setData] = useState<Dashboard | null>(null),
    [loading, setLoading] = useState(true);
  const [location, setLocation] = useState(initialPath),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [help, setHelp] = useState(false),
    [busyLogout, setBusyLogout] = useState(false);
  const t = copy[lang];
  const isPublicAliceGuide =
    location === "/help/alice" || location === "/en/help/alice";
  const isLanding = location === "/" || location === "/en/";
  const guidePath = lang === "en" ? "/en/help/alice" : "/help/alice";
  const go: Go = (path) => {
    if (isPublicPath(location) || isPublicPath(path)) {
      window.location.assign(path);
      return;
    }
    window.history.pushState({}, "", path);
    setLocation(path);
    setError("");
    window.scrollTo({ top: 0, behavior: "instant" });
  };
  const report: Report = (error) => {
    const code = error instanceof ApiFailure ? error.code : "NETWORK";
    if (code === "AUTH_REQUIRED") setData(null);
    setError(t.errors[code] ?? t.errors.INTERNAL_ERROR!);
  };
  const refresh = async () => {
    setData(await api<Dashboard>("/me"));
  };
  const mutate = async (path: string, method: string, body?: unknown) => {
    await api(path, method, body, data?.csrf);
    const next = await api<Dashboard>("/me");
    setData(next);
    return next;
  };
  useEffect(() => {
    updatePageMetadata(location);
  }, [location]);
  useEffect(() => {
    void api<Dashboard>("/me")
      .then(setData)
      .catch((error: unknown) => {
        if (!(error instanceof ApiFailure && error.status === 401))
          setError(copy[lang].errors.NETWORK!);
      })
      .finally(() => setLoading(false));
    const pop = () => {
      setLocation(window.location.pathname);
      setError("");
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.setItem("hub-language", lang);
  }, [lang]);
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 5500);
    return () => window.clearTimeout(timer);
  }, [notice]);
  const page: Page = tabs.includes(location.slice(1) as Page)
    ? (location.slice(1) as Page)
    : "overview";
  const context: Context | null = data
    ? { data, t, lang, go, report, refresh, notify: setNotice, mutate }
    : null;
  return (
    <>
      <a href="#main" className="skip-link">
        {lang === "ru" ? "К содержимому" : "Skip to content"}
      </a>
      <header className="topbar">
        <Link
          go={go}
          href={data ? "/overview" : lang === "en" ? "/en/" : "/"}
          className="wordmark"
        >
          <CloudIcon size={28} weight="fill" aria-hidden="true" />
          <span>
            iCloud <span className="wordmark-sub">MCP Hub</span>
          </span>
        </Link>
        <div className="topbar-actions">
          <button
            type="button"
            className="language-button"
            onClick={() => {
              if (isPublicPath(location)) {
                go(
                  lang === "ru"
                    ? isLanding
                      ? "/en/"
                      : "/en/help/alice"
                    : isLanding
                      ? "/"
                      : "/help/alice",
                );
              } else setLang(lang === "ru" ? "en" : "ru");
            }}
            aria-label={
              lang === "ru" ? "Switch to English" : "Переключить на русский"
            }
          >
            {lang === "ru" ? "EN" : "RU"}
          </button>
          {isPublicPath(location) && (
            <a
              className="public-account-link"
              href={data ? "/overview" : "/login"}
            >
              {data ? (lang === "ru" ? "Кабинет" : "Account") : t.login}
            </a>
          )}
          <button
            type="button"
            className="icon-button"
            onClick={() => setHelp(true)}
            aria-label={t.help}
          >
            <QuestionIcon size={23} />
          </button>
          {data && (
            <details className="profile-menu">
              <summary aria-label={t.settings}>
                <span className="avatar">
                  {data.user.name.slice(0, 1).toUpperCase()}
                </span>
              </summary>
              <div className="menu-content">
                <strong>{data.user.name}</strong>
                <span>{data.user.email}</span>
                <Link href="/settings" go={go}>
                  <GearSixIcon size={18} aria-hidden="true" />
                  {t.settings}
                </Link>
                <button
                  type="button"
                  disabled={busyLogout}
                  onClick={async () => {
                    setBusyLogout(true);
                    try {
                      await api("/auth/logout", "POST", undefined, data.csrf);
                      setData(null);
                      go("/login");
                    } catch (error) {
                      report(error);
                    } finally {
                      setBusyLogout(false);
                    }
                  }}
                >
                  <SignOutIcon size={18} aria-hidden="true" />
                  {t.logout}
                </button>
              </div>
            </details>
          )}
        </div>
      </header>
      {isLanding ? (
        <LandingPage lang={lang} signedIn={Boolean(data)} />
      ) : isPublicAliceGuide ? (
        <main id="main" className="main-container public-alice-guide">
          {error && (
            <div className="alert error" role="alert">
              {error}
            </div>
          )}
          <nav
            className="guide-breadcrumb"
            aria-label={lang === "ru" ? "Навигация" : "Breadcrumb"}
          >
            <a href={lang === "en" ? "/en/" : "/"}>iCloud MCP Hub</a>
            <span aria-hidden="true"> / </span>
            <span>
              {lang === "ru" ? "Подключение к Алисе AI" : "Connect to Alice AI"}
            </span>
          </nav>
          <Heading title={t.alicePublicTitle} />
          <div className="guide-start-actions">
            <Link
              href={data ? "/agent" : "/register"}
              go={go}
              className="button primary"
            >
              {data ? t.aliceOpenDashboard : t.aliceGetStarted}
            </Link>
            {!data && (
              <Link href="/login" go={go}>
                {t.login}
              </Link>
            )}
          </div>
          <AliceGuide
            t={t}
            report={report}
            mcpUrl={data?.mcpUrl ?? `${initialOrigin}/mcp`}
            showExamples
            showHeader={false}
          />
        </main>
      ) : loading ? (
        <main id="main" className="loading-screen">
          <CloudIcon
            size={60}
            className="loading-cloud"
            aria-label={t.pleaseWait}
          />
          <span>{t.pleaseWait}</span>
        </main>
      ) : data && context ? (
        <>
          <nav
            className="tabs"
            aria-label={lang === "ru" ? "Личный кабинет" : "Dashboard"}
          >
            {tabs.map((tab) => (
              <Link
                key={tab}
                href={`/${tab}`}
                go={go}
                aria-current={page === tab ? "page" : undefined}
              >
                {t[tab]}
              </Link>
            ))}
          </nav>
          <main id="main" className="main-container" key={page}>
            {error && (
              <div className="alert error" role="alert">
                <span>{error}</span>
                <button
                  type="button"
                  aria-label={t.close}
                  onClick={() => setError("")}
                >
                  <XIcon size={18} />
                </button>
              </div>
            )}
            {page === "overview" && <Overview {...context} />}
            {page === "connection" && <ConnectionPage {...context} />}
            {page === "services" && (
              <ServicesPage
                {...context}
                key={data.connection?.updatedAt ?? "none"}
              />
            )}
            {page === "agent" && <AgentPage {...context} />}
            {page === "settings" && (
              <SettingsPage
                {...context}
                signedOut={(message) => {
                  setData(null);
                  setNotice(message);
                  go("/login");
                }}
              />
            )}
          </main>
        </>
      ) : (
        <main id="main" className="auth-container">
          <AuthPage
            key={location === "/register" ? "register" : "login"}
            t={t}
            mode={location === "/register" ? "register" : "login"}
            go={go}
            error={error}
            report={report}
            onSuccess={(result) => {
              setData(result);
              go("/overview");
            }}
          />
        </main>
      )}
      <footer className="footer">
        <span>
          {t.brand} · {t.footer}
        </span>
        <Link href={guidePath} go={go}>
          {t.aliceGuideLink}
        </Link>
        <button type="button" onClick={() => setHelp(true)}>
          {t.about}
        </button>
        <span className="footer-privacy">
          <LockSimpleIcon size={13} aria-hidden="true" />
          {t.privacy}
        </span>
      </footer>
      {notice && (
        <div className="toast" role="status">
          <CheckCircleIcon size={22} weight="fill" aria-hidden="true" />
          {notice}
        </div>
      )}
      {help && (
        <Modal title={t.helpTitle} close={() => setHelp(false)} t={t}>
          <p>{t.helpText}</p>
          <div className="help-services">
            {serviceNames.map((service) => (
              <div key={service}>
                <ServiceIcon service={service} />
                <span>{t[service]}</span>
              </div>
            ))}
          </div>
          <p className="muted">{t.independent}</p>
          <Link
            href={guidePath}
            className="help-guide-link"
            go={(path) => {
              setHelp(false);
              go(path);
            }}
          >
            {t.aliceGuideLink}
          </Link>
          <a
            className="text-link"
            href={`https://github.com/lemilleur/icloud-mcp-hub/blob/main/docs/setup-alice${lang === "ru" ? "" : ".en"}.md`}
            target="_blank"
            rel="noreferrer"
          >
            {t.docs}
          </a>
        </Modal>
      )}
    </>
  );
}

function AuthPage({
  t,
  mode,
  go,
  onSuccess,
  error,
  report,
}: {
  t: Text;
  mode: "login" | "register";
  go: Go;
  onSuccess: (data: Dashboard) => void;
  error: string;
  report: Report;
}) {
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(false),
    [localError, setLocalError] = useState("");
  const registering = mode === "register";
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    if (registering && password !== confirmation) {
      setLocalError(t.mismatch);
      return;
    }
    setBusy(true);
    try {
      onSuccess(
        await api<Dashboard>(`/auth/${mode}`, "POST", {
          email: email.trim(),
          password,
          ...(registering ? { name: name.trim() } : {}),
        }),
      );
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <section className="auth-story">
        <span className="hero-cloud">
          <CloudIcon size={72} weight="fill" aria-hidden="true" />
        </span>
        <h1>{t.loginTitle}</h1>
        <p>{t.loginSubtitle}</p>
        <div className="auth-apps">
          {serviceNames.map((service) => (
            <div key={service}>
              <ServiceIcon service={service} large />
              <span>{t[service]}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="auth-panel">
        <div className="auth-panel-top">
          <span className="mini-cloud">
            <CloudIcon size={32} weight="fill" aria-hidden="true" />
          </span>
          <h2>{registering ? t.createTitle : t.welcome}</h2>
          <p>{t.accountHint}</p>
          <Link href="/help/alice" go={go} className="auth-guide-link">
            {t.aliceGuideLink}
          </Link>
        </div>
        <form onSubmit={submit} key={mode}>
          {registering && (
            <Field id="signup-name" label={t.name}>
              <input
                id="signup-name"
                autoComplete="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={80}
              />
            </Field>
          )}
          <Field id="login-email" label={t.email}>
            <input
              id="login-email"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              maxLength={254}
            />
          </Field>
          <PasswordField
            id="login-password"
            t={t}
            label={t.password}
            value={password}
            onChange={setPassword}
            minimum={registering ? 12 : undefined}
            hint={registering ? t.passwordHint : undefined}
            autoComplete={registering ? "new-password" : "current-password"}
          />
          {registering && (
            <PasswordField
              id="signup-confirm"
              t={t}
              label={t.confirmPassword}
              value={confirmation}
              onChange={setConfirmation}
              autoComplete="new-password"
            />
          )}
          {(localError || error) && (
            <p className="form-error" role="alert">
              {localError || error}
            </p>
          )}
          <Button type="submit" busy={busy} className="full-width">
            {registering ? t.register : t.login}
          </Button>
        </form>
        <p className="auth-alternative">
          {registering ? t.hasAccount : t.noAccount}{" "}
          <Link go={go} href={registering ? "/login" : "/register"}>
            {registering ? t.login : t.register}
          </Link>
        </p>
      </section>
    </>
  );
}

function Overview({ data, t, go, lang }: Context) {
  const connected = !!data.connection,
    ready = !!data.token;
  const steps = [
    [t.step1, t.step1Sub, connected],
    [t.step2, t.step2Sub, connected],
    [t.step3, t.step3Sub, ready],
  ] as const;
  return (
    <>
      <Heading title={t.overviewTitle} subtitle={t.overviewIntro} />
      <section className="overview-top">
        <div className="connection-card">
          <span className="eyebrow">{t.yourConnection}</span>
          <span className="connection-card-wordmark">
            iCloud<span className="hub-plus"> MCP Hub</span>
          </span>
          <p>{t.oneConnection}</p>
          <div className="connection-card-bottom">
            <div>
              {connected ? (
                <>
                  <span className="connection-pill">
                    <CheckCircleIcon
                      size={15}
                      weight="fill"
                      aria-hidden="true"
                    />
                    {t.connected}
                  </span>
                  <strong>{data.connection!.email}</strong>
                </>
              ) : (
                <span className="connection-caption">{t.step1Sub}</span>
              )}
            </div>
            <button type="button" onClick={() => go("/connection")}>
              {connected ? t.manageConnection : t.connectApple}
            </button>
          </div>
        </div>
        <div className="setup-panel">
          <span className="eyebrow muted">{t.brand}</span>
          <h2>{ready ? t.setupDone : t.setupTitle}</h2>
          <div className="setup-steps">
            {steps.map(([title, sub, done], index) => (
              <button
                type="button"
                className="setup-step"
                key={title}
                onClick={() =>
                  go(["/connection", "/services", "/agent"][index]!)
                }
              >
                <span className={`step-icon ${done ? "complete" : ""}`}>
                  {done ? (
                    <CheckIcon size={17} weight="bold" />
                  ) : index === 0 ? (
                    <CloudIcon size={20} />
                  ) : index === 1 ? (
                    <ShieldCheckIcon size={20} />
                  ) : (
                    <KeyIcon size={20} />
                  )}
                </span>
                <span>
                  <strong>{title}</strong>
                  <small>{sub}</small>
                </span>
              </button>
            ))}
          </div>
        </div>
      </section>
      <section className="services-section">
        <div className="section-heading">
          <div>
            <h2>{t.chooseServices}</h2>
            <p>{t.servicesIntro}</p>
          </div>
          <Link go={go} href="/services">
            {t.configure}
          </Link>
        </div>
        <div className="service-grid">
          {serviceNames.map((service) => {
            const active = data.connection?.services.includes(service),
              Icon = icons[service];
            return (
              <article className="service-card overview-service" key={service}>
                <div className="service-card-heading">
                  <ServiceIcon service={service} />
                  <div>
                    <h3>{t[service]}</h3>
                    <p>{t[`${service}Intro`]}</p>
                  </div>
                </div>
                <div className="service-card-body">
                  <span
                    className={`service-status ${active ? "available" : ""}`}
                  >
                    {active ? (
                      <CheckCircleIcon size={17} weight="fill" />
                    ) : (
                      <Icon size={17} />
                    )}
                    {active ? t.connected : t.notConnected}
                  </span>
                  <p>
                    {active
                      ? data.connection?.permissions[writeKeys[service]] ||
                        data.connection?.permissions[deleteKeys[service]] ||
                        (service === "mail" &&
                          data.connection?.permissions.allowSend)
                        ? t.readWrite
                        : t.readOnly
                      : t.disabled}
                  </p>
                  <Link go={go} href={connected ? "/services" : "/connection"}>
                    {t.configure}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>
      <section className="activity-section">
        <h2>{t.activity}</h2>
        {data.events.length ? (
          <div className="activity-list">
            {data.events.slice(0, 4).map((event, index) => (
              <div key={`${event.date}-${index}`}>
                <span className="activity-icon">
                  <ShieldCheckIcon size={19} aria-hidden="true" />
                </span>
                <span>{t.events[event.action] ?? t.accountActivity}</span>
                <time dateTime={event.date}>
                  {new Date(event.date).toLocaleString(lang, {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </time>
              </div>
            ))}
          </div>
        ) : (
          <p className="muted">{t.noActivity}</p>
        )}
      </section>
    </>
  );
}

function ConnectionPage({
  data,
  t,
  go,
  report,
  mutate,
  notify,
  lang,
}: Context) {
  const [email, setEmail] = useState(data.connection?.email ?? ""),
    [password, setPassword] = useState("");
  const [mailEmail, setMailEmail] = useState(() => {
    const saved = data.connection?.mailEmail ?? data.connection?.email ?? "";
    return data.connection?.statuses.mail?.state === "connected" ||
      /@(icloud\.com|me\.com|mac\.com)$/iu.test(saved)
      ? saved
      : "";
  });
  const [lastStatuses, setLastStatuses] = useState<
    Connection["statuses"] | null
  >(null);
  const [selected, setSelected] = useState<Service[]>(
    data.connection
      ? serviceNames.filter((service) => !!data.connection!.statuses[service])
      : ["calendar", "contacts"],
  );
  const [timezone, setTimezone] = useState(
    data.connection?.timezone ??
      Intl.DateTimeFormat().resolvedOptions().timeZone ??
      "UTC",
  );
  const [busy, setBusy] = useState(false),
    [disconnecting, setDisconnecting] = useState(false),
    [showPasswordGuide, setShowPasswordGuide] = useState(false),
    [showConnectionGuide, setShowConnectionGuide] = useState(false),
    [confirm, setConfirm] = useState(false),
    [localError, setLocalError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setLocalError("");
    setLastStatuses(null);
    if (!selected.length) {
      setLocalError(t.atLeastOne);
      return;
    }
    setBusy(true);
    try {
      const updated = await mutate("/apple/connect", "POST", {
        email: email.trim(),
        ...(selected.includes("mail") ? { mailEmail: mailEmail.trim() } : {}),
        password: password.trim(),
        services: selected,
        timezone,
      });
      setPassword("");
      const partial = Object.values(updated.connection?.statuses ?? {}).some(
        (status) => status.state === "error" || status.smtpState === "error",
      );
      notify(partial ? t.partialConnection : t.connectedNotice);
      if (!partial) go("/services");
    } catch (error) {
      if (error instanceof ApiFailure && error.details?.statuses)
        setLastStatuses(error.details.statuses);
      report(error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading title={t.connectionTitle} subtitle={t.connectionIntro} />
      <div className="settings-columns">
        <section className="settings-column">
          {data.connection && (
            <div className="connected-account">
              <span className="connected-cloud">
                <CloudIcon size={29} weight="fill" />
              </span>
              <div>
                <strong>{data.connection.email}</strong>
                <span>
                  {t.connectedOn}{" "}
                  {new Date(data.connection.createdAt).toLocaleDateString(lang)}
                </span>
              </div>
              <CheckCircleIcon size={24} weight="fill" className="green" />
            </div>
          )}
          <form onSubmit={submit} className="connection-form">
            {(lastStatuses ?? data.connection?.statuses) && (
              <CheckResults
                statuses={lastStatuses ?? data.connection!.statuses}
                t={t}
              />
            )}
            <Field
              id="apple-email"
              label={t.appleEmail}
              hint={t.appleEmailHint}
            >
              <input
                id="apple-email"
                type="email"
                autoComplete="off"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
                placeholder="name@example.com"
              />
            </Field>
            <button
              className="text-link password-help-link"
              type="button"
              onClick={() => setShowConnectionGuide(true)}
            >
              {t.connectionScreenshotHelp}
            </button>
            <PasswordField
              id="apple-password"
              t={t}
              label={t.appPassword}
              hint={t.appPasswordHint}
              value={password}
              onChange={setPassword}
              autoComplete="off"
            />
            <button
              className="text-link password-help-link"
              type="button"
              onClick={() => setShowPasswordGuide(true)}
            >
              {t.passwordGuide}
            </button>
            <fieldset className="service-picker">
              <legend>{t.selectCheck}</legend>
              {serviceNames.map((service) => (
                <label key={service}>
                  <input
                    type="checkbox"
                    checked={selected.includes(service)}
                    onChange={() =>
                      setSelected(
                        selected.includes(service)
                          ? selected.filter((entry) => entry !== service)
                          : [...selected, service],
                      )
                    }
                  />
                  <ServiceIcon service={service} />
                  <span>{t[service]}</span>
                </label>
              ))}
            </fieldset>
            {selected.includes("mail") && (
              <div className="mail-connection-fields">
                <p className="mail-only-note">{t.mailOnly}</p>
                <Field
                  id="mail-email"
                  label={t.mailEmail}
                  hint={t.mailEmailHint}
                >
                  <input
                    id="mail-email"
                    type="email"
                    autoComplete="off"
                    value={mailEmail}
                    onChange={(event) => setMailEmail(event.target.value)}
                    required
                    maxLength={254}
                    placeholder="name@icloud.com"
                    aria-describedby="mail-email-hint"
                  />
                </Field>
              </div>
            )}
            <Field id="timezone" label={t.timezone}>
              <select
                id="timezone"
                value={timezone}
                onChange={(event) => setTimezone(event.target.value)}
                required
              >
                <optgroup label={t.commonTimezones}>
                  {commonTimezones.map((zone) => (
                    <option key={zone} value={zone}>
                      {zone}
                    </option>
                  ))}
                </optgroup>
                <optgroup label={t.otherTimezones}>
                  {[...new Set([timezone, ...availableTimezones])]
                    .filter((zone) => !commonTimezones.includes(zone))
                    .sort()
                    .map((zone) => (
                      <option key={zone} value={zone}>
                        {zone}
                      </option>
                    ))}
                </optgroup>
              </select>
            </Field>
            {data.connection && (
              <p className="field-hint change-note">{t.connectionNote}</p>
            )}
            {localError && (
              <p className="form-error" role="alert">
                {localError}
              </p>
            )}
            <Button type="submit" busy={busy}>
              {busy ? t.checking : data.connection ? t.replace : t.connect}
            </Button>
            {busy && (
              <p className="checking-hint" role="status">
                {t.checkingHint}
              </p>
            )}
          </form>
          {data.connection && (
            <div className="danger-section">
              <Button variant="text" onClick={() => setConfirm(true)}>
                {t.disconnect}
              </Button>
            </div>
          )}
        </section>
        <aside className="settings-aside">
          <div className="aside-icon">
            <KeyIcon size={30} />
          </div>
          <h2>{t.passwordGuide}</h2>
          <ApplePasswordGuide t={t} report={report} />
          <button
            className="text-link password-help-link"
            type="button"
            onClick={() => setShowPasswordGuide(true)}
          >
            {t.showScreenshots}
          </button>
          <a
            className="text-link"
            href="https://account.apple.com"
            target="_blank"
            rel="noreferrer"
          >
            {t.openApple}
          </a>
          <div className="privacy-note">
            <ShieldCheckIcon size={25} />
            <p>{t.securityNote}</p>
          </div>
        </aside>
      </div>
      {showPasswordGuide && (
        <Modal
          title={t.passwordGuide}
          close={() => setShowPasswordGuide(false)}
          t={t}
          wide
        >
          <ApplePasswordGuide t={t} report={report} showImages />
        </Modal>
      )}
      {showConnectionGuide && (
        <Modal
          title={t.connectionScreenshotHelp}
          close={() => setShowConnectionGuide(false)}
          t={t}
          wide
        >
          <ConnectionScreenshotGuide t={t} />
        </Modal>
      )}
      {confirm && (
        <Modal title={t.disconnectTitle} close={() => setConfirm(false)} t={t}>
          <p>{t.disconnectText}</p>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t.cancel}
            </Button>
            <Button
              variant="danger"
              busy={disconnecting}
              onClick={async () => {
                setDisconnecting(true);
                try {
                  await mutate("/apple", "DELETE");
                  setConfirm(false);
                  setPassword("");
                } catch (error) {
                  report(error);
                } finally {
                  setDisconnecting(false);
                }
              }}
            >
              {t.disconnect}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function ServicesPage({ data, t, go, report, mutate, notify }: Context) {
  const [services, setServices] = useState<Service[]>(
    data.connection?.services ?? [],
  );
  const [permissions, setPermissions] = useState<Permissions>(
    () =>
      Object.fromEntries(
        Object.keys(emptyPermissions).map((key) => [
          key,
          !!data.connection?.permissions[key as PermissionKey],
        ]),
      ) as Permissions,
  );
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  if (!data.connection)
    return (
      <>
        <Heading title={t.servicesTitle} subtitle={t.permissionsIntro} />
        <Empty t={t} go={go} />
      </>
    );
  const setPermission = (key: PermissionKey, value: boolean) =>
    setPermissions({ ...permissions, [key]: value });
  return (
    <>
      <Heading title={t.servicesTitle} subtitle={t.permissionsIntro} />
      <div className="service-grid permissions-grid">
        {serviceNames.map((service) => {
          const enabled = services.includes(service),
            verified =
              data.connection!.statuses[service]?.state === "connected";
          return (
            <section className="service-card" key={service}>
              <div className="service-card-heading">
                <ServiceIcon service={service} />
                <div>
                  <h2>{t[service]}</h2>
                  <p>{t[`${service}Intro`]}</p>
                </div>
              </div>
              <div className="permission-body">
                {service === "mail" && (
                  <p className="mail-only-note">{t.mailOnly}</p>
                )}
                <Switch
                  label={t.access}
                  hint={t.accessHint}
                  checked={enabled}
                  disabled={!verified || busy}
                  onChange={(value) =>
                    setServices(
                      value
                        ? [...services, service]
                        : services.filter((entry) => entry !== service),
                    )
                  }
                />
                {!verified ? (
                  <p className="not-verified">
                    {data.connection!.statuses[service]?.state === "error"
                      ? t.checkErrors[
                          data.connection!.statuses[service]?.code ??
                            "CONNECTION_ERROR"
                        ]
                      : t.notVerified}{" "}
                    <Link go={go} href="/connection">
                      {t.connection}
                    </Link>
                  </p>
                ) : (
                  <>
                    <div className="permission-divider" />
                    <Switch
                      label={
                        service === "calendar"
                          ? t.writeCalendar
                          : service === "contacts"
                            ? t.writeContacts
                            : t.writeMail
                      }
                      checked={permissions[writeKeys[service]]}
                      disabled={!enabled || busy}
                      onChange={(value) =>
                        setPermission(writeKeys[service], value)
                      }
                    />
                    {service === "mail" && (
                      <Switch
                        label={t.sendMail}
                        checked={permissions.allowSend}
                        disabled={
                          !enabled ||
                          busy ||
                          data.connection!.statuses.mail?.smtpState === "error"
                        }
                        onChange={(value) => setPermission("allowSend", value)}
                      />
                    )}
                    {service === "mail" &&
                      data.connection!.statuses.mail?.smtpState === "error" && (
                        <p className="not-verified">{t.smtpUnavailable}</p>
                      )}
                    <Switch
                      label={
                        service === "calendar"
                          ? t.deleteCalendar
                          : service === "contacts"
                            ? t.deleteContacts
                            : t.deleteMail
                      }
                      hint={t.deleteHint}
                      checked={permissions[deleteKeys[service]]}
                      disabled={!enabled || busy}
                      onChange={(value) =>
                        setPermission(deleteKeys[service], value)
                      }
                    />
                  </>
                )}
              </div>
            </section>
          );
        })}
      </div>
      <div className="permissions-bottom">
        <p>
          <ShieldCheckIcon size={22} aria-hidden="true" />
          {t.permissionNote}
        </p>
        <Button
          busy={busy}
          onClick={async () => {
            setError("");
            if (!services.length) {
              setError(t.atLeastOne);
              return;
            }
            setBusy(true);
            try {
              await mutate("/apple/permissions", "PUT", {
                services,
                permissions,
              });
              notify(t.saved);
            } catch (error) {
              report(error);
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? t.saving : t.save}
        </Button>
      </div>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

function AccessHeader({
  t,
  report,
  token,
}: {
  t: Text;
  report: Report;
  token?: string;
}) {
  return (
    <section className="access-header" aria-label={t.httpHeaderTitle}>
      <h3>{t.httpHeaderTitle}</h3>
      <dl className="connection-fields">
        <div>
          <dt>{t.headerName}</dt>
          <dd>
            <code>Authorization</code>
            <CopyButton value="Authorization" t={t} report={report} />
          </dd>
        </div>
        <div>
          <dt>{t.headerValue}</dt>
          <dd>
            <code>Bearer {token ?? "YOUR_PERSONAL_TOKEN"}</code>
            {token && (
              <CopyButton
                value={`Bearer ${token}`}
                t={t}
                report={report}
                label={t.copyHeaderValue}
              />
            )}
          </dd>
        </div>
      </dl>
      <p className="field-hint">{token ? t.headerIssuedHint : t.headerHint}</p>
    </section>
  );
}

function GuideScreenshot({
  src,
  caption,
  width,
  height,
  t,
}: {
  src: string;
  caption: string;
  width: number;
  height: number;
  t: Text;
}) {
  return (
    <figure className="guide-screenshot">
      <a
        href={src}
        target="_blank"
        rel="noreferrer"
        aria-label={`${caption}. ${t.aliceScreenshotZoom}`}
      >
        <img
          src={src}
          alt={caption}
          width={width}
          height={height}
          loading="lazy"
        />
      </a>
      <figcaption>
        {caption} ·{" "}
        <a href={src} target="_blank" rel="noreferrer">
          {t.aliceScreenshotZoom}
        </a>
      </figcaption>
    </figure>
  );
}

function ConnectionScreenshotGuide({ t }: { t: Text }) {
  return (
    <div>
      <p>{t.connectionScreenshotHint}</p>
      <GuideScreenshot
        src={hubAppleConnectionImage}
        caption={t.connectionScreenshotCaption}
        width={1052}
        height={1495}
        t={t}
      />
    </div>
  );
}

function ApplePasswordGuide({
  t,
  report,
  showImages = false,
}: {
  t: Text;
  report: Report;
  showImages?: boolean;
}) {
  return (
    <div className="apple-password-guide">
      <ol className="instructions">
        <li>
          <p>
            {t.guide1Start}{" "}
            <a
              className="inline-link"
              href="https://account.apple.com"
              target="_blank"
              rel="noreferrer"
            >
              account.apple.com
            </a>{" "}
            {t.guide1End}
          </p>
        </li>
        <li>
          <p>{t.guide2}</p>
          {showImages && (
            <GuideScreenshot
              src={applePasswordSettingsImage}
              caption={t.appleScreenshotSettings}
              width={1391}
              height={1131}
              t={t}
            />
          )}
        </li>
        <li>
          <p>{t.guide3}</p>
          <div className="guide-copy-value">
            <code>iCloud MCP Hub</code>
            <CopyButton
              value="iCloud MCP Hub"
              t={t}
              report={report}
              label={t.copyName}
            />
          </div>
          <p>{t.guide3After}</p>
          {showImages && (
            <GuideScreenshot
              src={applePasswordCreateImage}
              caption={t.appleScreenshotCreate}
              width={1613}
              height={975}
              t={t}
            />
          )}
        </li>
      </ol>
      <p className="field-hint">{t.appPasswordHint}</p>
    </div>
  );
}

function AliceGuide({
  t,
  report,
  mcpUrl,
  showExamples = false,
  showHeader = true,
}: {
  t: Text;
  report: Report;
  mcpUrl: string;
  showExamples?: boolean;
  showHeader?: boolean;
}) {
  const StepHeading = showHeader ? "h3" : "h2";
  return (
    <section className="alice-guide">
      {showHeader && (
        <>
          <h2>{t.aliceTitle}</h2>
          <p>{t.aliceIntro}</p>
        </>
      )}
      <ol className="alice-steps">
        <li>
          <StepHeading>{t.aliceStepToken}</StepHeading>
          <p>{t.aliceStepTokenHelp}</p>
          <p className="field-hint">{t.aliceTokenAlready}</p>
          {showExamples && (
            <details className="optional-instruction">
              <summary>{t.connectionScreenshotHelp}</summary>
              <ConnectionScreenshotGuide t={t} />
            </details>
          )}
          <details className="optional-instruction">
            <summary>{t.passwordGuide}</summary>
            <ApplePasswordGuide
              t={t}
              report={report}
              showImages={showExamples}
            />
          </details>
        </li>
        <li>
          <StepHeading>{t.aliceStepForm}</StepHeading>
          <p>{t.aliceStepFormHelp}</p>
          <ol className="instructions">
            <li>{t.aliceNavigateAct}</li>
            <li>{t.aliceNavigatePlugins}</li>
            <li>{t.aliceNavigateAdd}</li>
          </ol>
          <p className="field-hint">{t.aliceAlreadyOnPlugins}</p>
          <a
            href="https://alice.yandex.ru"
            target="_blank"
            rel="noreferrer"
            className="text-link"
          >
            {t.openAlice}
          </a>
          {showExamples && (
            <>
              <GuideScreenshot
                src={aliceOpenPluginsImage}
                caption={t.aliceScreenshotNavigation}
                width={1755}
                height={896}
                t={t}
              />
              <GuideScreenshot
                src={aliceFormImage}
                caption={t.aliceScreenshotForm}
                width={977}
                height={1120}
                t={t}
              />
            </>
          )}
          <dl className="connection-fields">
            <div>
              <dt>{t.aliceIcon}</dt>
              <dd>{t.aliceSkip}</dd>
            </div>
            <div>
              <dt>{t.aliceName}</dt>
              <dd>
                <span>iCloud MCP Hub</span>
                <CopyButton
                  value="iCloud MCP Hub"
                  t={t}
                  report={report}
                  label={t.copyName}
                />
              </dd>
            </div>
            <div>
              <dt>{t.aliceDescription}</dt>
              <dd>
                <span>{t.aliceDescriptionValue}</span>
                <CopyButton
                  value={t.aliceDescriptionValue}
                  t={t}
                  report={report}
                />
              </dd>
            </div>
            <div>
              <dt>{t.serverAddress}</dt>
              <dd>
                <code>{mcpUrl}</code>
                <CopyButton value={mcpUrl} t={t} report={report} />
              </dd>
            </div>
            <div>
              <dt>{t.aliceInstruction}</dt>
              <dd>{t.aliceSkip}</dd>
            </div>
          </dl>
          <details className="optional-instruction">
            <summary>{t.aliceOptionalPrompt}</summary>
            <p>{t.aliceInstructionValue}</p>
            <CopyButton value={t.aliceInstructionValue} t={t} report={report} />
          </details>
        </li>
        <li>
          <StepHeading>{t.aliceStepAdvanced}</StepHeading>
          <p>{t.aliceStepAdvancedHelp}</p>
          <aside
            className="alice-auth-important"
            role="note"
            aria-label={t.aliceImportant}
          >
            <strong>{t.aliceImportant}</strong>
            <p>{t.aliceTemplateHint}</p>
            <div className="alice-template-copy">
              <code>{"Bearer {token}"}</code>
              <CopyButton value="Bearer {token}" t={t} report={report} />
            </div>
            <p>{t.aliceTemplateWrong}</p>
            {showExamples && (
              <GuideScreenshot
                src={aliceBearerImportantImage}
                caption={t.aliceScreenshotImportant}
                width={1225}
                height={1284}
                t={t}
              />
            )}
          </aside>
          <dl className="connection-fields">
            <div>
              <dt>{t.aliceProtocol}</dt>
              <dd>Streamable HTTP</dd>
            </div>
            <div>
              <dt>{t.aliceAuthMethod}</dt>
              <dd>{t.aliceAuthMethodValue}</dd>
            </div>
            <div>
              <dt>{t.headerName}</dt>
              <dd>
                <code>Authorization</code>
                <CopyButton value="Authorization" t={t} report={report} />
              </dd>
            </div>
            <div>
              <dt>{t.aliceHeaderTemplate}</dt>
              <dd>
                <code>{"Bearer {token}"}</code>
                <CopyButton value="Bearer {token}" t={t} report={report} />
              </dd>
            </div>
          </dl>
        </li>
        <li>
          <StepHeading>{t.aliceStepPaste}</StepHeading>
          <dl className="connection-fields">
            <div>
              <dt>{t.aliceAccountToken}</dt>
              <dd>{t.aliceAccountTokenValue}</dd>
            </div>
          </dl>
          <p className="token-paste-hint">{t.aliceAccountTokenHint}</p>
          <p className="field-hint">{t.agentSecretsHint}</p>
        </li>
        <li>
          <StepHeading>{t.aliceStepTest}</StepHeading>
          <p>{t.aliceStepTestHelp}</p>
          <div className="alice-test-request">
            <code>{t.aliceTestPrompt}</code>
            <CopyButton value={t.aliceTestPrompt} t={t} report={report} />
          </div>
          <p className="field-hint">{t.aliceTestHint}</p>
        </li>
      </ol>
      <details className="alice-troubleshoot">
        <summary>{t.aliceTroubleshoot}</summary>
        <p>{t.aliceTroubleshootText}</p>
      </details>
    </section>
  );
}

function AgentPage({
  data,
  t,
  lang,
  go,
  report,
  refresh,
  mutate,
  notify,
}: Context) {
  const [secret, setSecret] = useState<string | null>(null),
    [confirm, setConfirm] = useState<"rotate" | "revoke" | null>(null),
    [busy, setBusy] = useState(false);
  const configuration = (token: string) =>
    JSON.stringify(
      {
        mcpServers: {
          icloud: {
            url: data.mcpUrl,
            headers: { Authorization: `Bearer ${token}` },
          },
        },
      },
      null,
      2,
    );
  const issue = async () => {
    setBusy(true);
    try {
      const result = await api<{ secret: string }>(
        "/tokens",
        "POST",
        undefined,
        data.csrf,
      );
      setConfirm(null);
      setSecret(result.secret);
      await refresh();
    } catch (error) {
      report(error);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <Heading title={t.agentTitle} subtitle={t.agentIntro} />
      <Link href="/help/alice" go={go} className="agent-guide-link">
        {t.aliceGuideLink}
      </Link>
      {!data.connection ? (
        <>
          <Empty t={t} go={go} />
          <details className="illustrated-help">
            <summary>{t.aliceGuideLink}</summary>
            <AliceGuide
              t={t}
              report={report}
              mcpUrl={data.mcpUrl}
              showExamples
            />
          </details>
        </>
      ) : (
        <div className="agent-layout">
          <section className="agent-main">
            <div className="address-block">
              <h2>{t.serverAddress}</h2>
              <div className="copy-line">
                <code>{data.mcpUrl}</code>
                <CopyButton value={data.mcpUrl} t={t} report={report} />
              </div>
            </div>
            <div className="token-block">
              <div className="block-heading">
                <div>
                  <h2>{t.personalToken}</h2>
                  <p>{t.tokenHint}</p>
                </div>
                <span className="key-icon">
                  <KeyIcon size={29} />
                </span>
              </div>
              <div className="token-display">
                {data.token ? (
                  <code>
                    {data.token.prefix}
                    <span>••••••••••••••••••••••••</span>
                  </code>
                ) : (
                  <span className="muted">{t.tokenMissing}</span>
                )}
              </div>
              {data.token && (
                <dl className="token-meta">
                  <div>
                    <dt>{t.created}</dt>
                    <dd>
                      {new Date(data.token.createdAt).toLocaleDateString(lang)}
                    </dd>
                  </div>
                  <div>
                    <dt>{t.lastUsed}</dt>
                    <dd>
                      {data.token.lastUsedAt
                        ? new Date(data.token.lastUsedAt).toLocaleString(lang)
                        : t.neverUsed}
                    </dd>
                  </div>
                </dl>
              )}
              <div className="token-actions">
                <Button
                  busy={busy}
                  onClick={() =>
                    data.token ? setConfirm("rotate") : void issue()
                  }
                >
                  {data.token ? t.rotateToken : t.createToken}
                </Button>
                {data.token && (
                  <Button variant="text" onClick={() => setConfirm("revoke")}>
                    {t.revokeToken}
                  </Button>
                )}
              </div>
            </div>
            <details className="illustrated-help">
              <summary>{t.aliceGuideLink}</summary>
              <AliceGuide
                t={t}
                report={report}
                mcpUrl={data.mcpUrl}
                showExamples
              />
            </details>
            <details className="configuration-block other-clients">
              <summary>{t.otherClients}</summary>
              <div className="block-heading">
                <h2>{t.configTitle}</h2>
                <CopyButton
                  value={configuration("YOUR_PERSONAL_TOKEN")}
                  t={t}
                  report={report}
                />
              </div>
              <p>{t.configHint}</p>
              <AccessHeader t={t} report={report} />
              <pre>
                <code>{configuration("YOUR_PERSONAL_TOKEN")}</code>
              </pre>
            </details>
          </section>
          <aside className="agent-aside">
            <span className="aside-shield">
              <ShieldCheckIcon size={42} weight="regular" />
            </span>
            <h2>{t.aboutAccess}</h2>
            <p>{t.aboutAccessSub}</p>
            <Link go={go} href="/services">
              {t.configure}
            </Link>
          </aside>
        </div>
      )}
      {secret && (
        <Modal title={t.tokenTitle} close={() => setSecret(null)} t={t} wide>
          <p>{t.tokenOnce}</p>
          <div className="new-secret">
            <code>{secret}</code>
            <CopyButton value={secret} t={t} report={report} />
          </div>
          <p className="token-paste-hint">{t.tokenPasteHint}</p>
          <details className="illustrated-help">
            <summary>{t.tokenScreenshotHelp}</summary>
            <GuideScreenshot
              src={aliceBearerImportantImage}
              caption={t.aliceScreenshotImportant}
              width={1225}
              height={1284}
              t={t}
            />
          </details>
          <details className="other-clients">
            <summary>{t.otherClients}</summary>
            <AccessHeader t={t} report={report} token={secret} />
            <pre className="secret-config">
              <code>{configuration(secret)}</code>
            </pre>
            <CopyButton
              value={configuration(secret)}
              t={t}
              report={report}
              label={t.copiedConfig}
            />
          </details>
          <div className="modal-actions">
            <Button onClick={() => setSecret(null)}>{t.tokenSaved}</Button>
          </div>
        </Modal>
      )}
      {confirm && (
        <Modal
          title={confirm === "rotate" ? t.rotateTitle : t.revokeTitle}
          close={() => setConfirm(null)}
          t={t}
        >
          <p>{confirm === "rotate" ? t.rotateText : t.revokeText}</p>
          <div className="modal-actions">
            <Button variant="secondary" onClick={() => setConfirm(null)}>
              {t.cancel}
            </Button>
            <Button
              variant={confirm === "revoke" ? "danger" : "primary"}
              busy={busy}
              onClick={async () => {
                if (confirm === "rotate") {
                  await issue();
                  return;
                }
                setBusy(true);
                try {
                  await mutate("/tokens/current", "DELETE");
                  setConfirm(null);
                  notify(t.tokenRevoked);
                } catch (error) {
                  report(error);
                } finally {
                  setBusy(false);
                }
              }}
            >
              {confirm === "rotate" ? t.rotateToken : t.revokeToken}
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}

function SettingsPage({
  data,
  t,
  report,
  mutate,
  notify,
  signedOut,
}: Context & { signedOut: (message: string) => void }) {
  const [name, setName] = useState(data.user.name),
    [current, setCurrent] = useState(""),
    [password, setPassword] = useState(""),
    [confirmation, setConfirmation] = useState("");
  const [busy, setBusy] = useState(""),
    [showDelete, setShowDelete] = useState(false),
    [deletePassword, setDeletePassword] = useState(""),
    [localError, setLocalError] = useState("");
  return (
    <>
      <Heading title={t.settingsTitle} subtitle={t.settingsIntro} />
      <div className="settings-columns">
        <section className="settings-column">
          <form
            className="account-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy("profile");
              try {
                await mutate("/account", "PATCH", { name });
                notify(t.saved);
              } catch (error) {
                report(error);
              } finally {
                setBusy("");
              }
            }}
          >
            <h2>{t.profile}</h2>
            <p className="muted">{t.profileSub}</p>
            <Field id="profile-name" label={t.name}>
              <input
                id="profile-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={80}
                autoComplete="name"
              />
            </Field>
            <Field id="profile-email" label={t.email}>
              <input
                id="profile-email"
                type="email"
                value={data.user.email}
                readOnly
              />
            </Field>
            <Button type="submit" variant="secondary" busy={busy === "profile"}>
              {t.save}
            </Button>
          </form>
          <form
            className="account-form password-form"
            onSubmit={async (event) => {
              event.preventDefault();
              setLocalError("");
              if (password !== confirmation) {
                setLocalError(t.mismatch);
                return;
              }
              setBusy("password");
              try {
                await api(
                  "/account/password",
                  "PUT",
                  { currentPassword: current, newPassword: password },
                  data.csrf,
                );
                signedOut(t.passwordChanged);
              } catch (error) {
                report(error);
              } finally {
                setBusy("");
              }
            }}
          >
            <h2>{t.passwordSection}</h2>
            <PasswordField
              id="current-password"
              label={t.currentPassword}
              t={t}
              value={current}
              onChange={setCurrent}
            />
            <PasswordField
              id="new-password"
              label={t.newPassword}
              t={t}
              value={password}
              onChange={setPassword}
              hint={t.passwordHint}
              minimum={12}
              autoComplete="new-password"
            />
            <PasswordField
              id="password-confirm"
              label={t.confirmPassword}
              t={t}
              value={confirmation}
              onChange={setConfirmation}
              autoComplete="new-password"
            />
            {localError && (
              <p className="form-error" role="alert">
                {localError}
              </p>
            )}
            <Button
              type="submit"
              variant="secondary"
              busy={busy === "password"}
            >
              {t.changePassword}
            </Button>
          </form>
        </section>
        <aside className="settings-aside account-aside">
          <span className="aside-icon">
            <ShieldCheckIcon size={30} />
          </span>
          <h2>{t.sessions}</h2>
          <Button
            variant="text"
            busy={busy === "sessions"}
            onClick={async () => {
              setBusy("sessions");
              try {
                await api("/auth/logout-others", "POST", undefined, data.csrf);
                notify(t.sessionsCleared);
              } catch (error) {
                report(error);
              } finally {
                setBusy("");
              }
            }}
          >
            {t.logoutOthers}
          </Button>
          <div className="aside-danger">
            <h2>{t.deleteAccount}</h2>
            <p>{t.deleteAccountText}</p>
            <Button variant="text" onClick={() => setShowDelete(true)}>
              {t.deleteAccount}
            </Button>
          </div>
        </aside>
      </div>
      {showDelete && (
        <Modal
          title={t.deleteAccountTitle}
          close={() => {
            setShowDelete(false);
            setDeletePassword("");
          }}
          t={t}
        >
          <p>{t.deleteAccountText}</p>
          <form
            onSubmit={async (event) => {
              event.preventDefault();
              setBusy("delete");
              try {
                await api(
                  "/account",
                  "DELETE",
                  { password: deletePassword },
                  data.csrf,
                );
                signedOut("");
              } catch (error) {
                report(error);
              } finally {
                setBusy("");
              }
            }}
          >
            <PasswordField
              id="delete-password"
              label={t.confirmPasswordLabel}
              t={t}
              value={deletePassword}
              onChange={setDeletePassword}
            />
            <div className="modal-actions">
              <Button
                variant="secondary"
                onClick={() => {
                  setShowDelete(false);
                  setDeletePassword("");
                }}
              >
                {t.cancel}
              </Button>
              <Button variant="danger" type="submit" busy={busy === "delete"}>
                {t.deleteConfirm}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
