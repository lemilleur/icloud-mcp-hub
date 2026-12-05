import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { ApiError, PortalModel } from "./model.js";
import { csrfToken, equalSecret } from "./password.js";
import { TokenRateLimiter } from "../hosted/rate-limit.js";
import { structuredLog } from "../hosted/log.js";

const email = z
  .email()
  .max(254)
  .transform((value) => value.trim().toLowerCase());
const password = z.string().min(12).max(128);
const services = z
  .array(z.enum(["mail", "calendar", "contacts"]))
  .min(1)
  .max(3)
  .refine((values) => new Set(values).size === values.length);
const name = z.string().trim().min(1).max(80);
const permissionSchema = z
  .object({
    allowSend: z.boolean(),
    allowMailWrite: z.boolean(),
    allowCalendarWrite: z.boolean(),
    allowContactsWrite: z.boolean(),
    allowCalendarDelete: z.boolean(),
    allowContactsDelete: z.boolean(),
    allowMailDelete: z.boolean(),
  })
  .strict()
  .transform((value) => ({
    ...value,
    readOnly: false,
    allowDelete: false,
    allowExpunge: false,
  }));

const headers = {
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "referrer-policy": "same-origin",
  "x-frame-options": "DENY",
  "x-robots-tag": "noindex, nofollow",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
  "content-security-policy":
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};

export interface PortalHttpOptions {
  publicUrl: string;
  csrfKey: Uint8Array;
  staticDirectory?: string;
  googleSiteVerification?: string;
  yandexVerification?: string;
}
export function createPortalHandler(
  model: PortalModel,
  options: PortalHttpOptions,
  mcp: (request: Request, peer: string) => Promise<Response>,
) {
  const publicUrl = new URL(options.publicUrl).origin;
  const secure = publicUrl.startsWith("https:");
  const cookieName = secure ? "__Host-hub_session" : "hub_session";
  const limiter = new TokenRateLimiter(30, 60_000);
  const appleLimiter = new TokenRateLimiter(5, 60_000);
  const mutationLimiter = new TokenRateLimiter(60, 60_000);
  const json = (
    status: number,
    body: unknown,
    extra: Record<string, string> = {},
  ) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...headers,
        "content-type": "application/json; charset=utf-8",
        ...extra,
      },
    });
  const cookie = (value: string, maxAge: number) =>
    `${cookieName}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
  const getSession = (request: Request) => {
    const values = (request.headers.get("cookie") ?? "")
      .split(";")
      .map((part) => part.trim());
    return (
      values
        .find((part) => part.startsWith(`${cookieName}=`))
        ?.slice(cookieName.length + 1) ?? ""
    );
  };
  async function body<T>(request: Request, schema: z.ZodType<T>): Promise<T> {
    if (!request.headers.get("content-type")?.startsWith("application/json"))
      throw new ApiError(415, "JSON_REQUIRED");
    const text = await request.text();
    if (Buffer.byteLength(text) > 32_768)
      throw new ApiError(413, "REQUEST_TOO_LARGE");
    let value: unknown;
    try {
      value = JSON.parse(text);
    } catch {
      throw new ApiError(400, "INVALID_INPUT");
    }
    const parsed = schema.safeParse(value);
    if (!parsed.success) throw new ApiError(400, "INVALID_INPUT");
    return parsed.data;
  }
  return async (request: Request, peer: string): Promise<Response> => {
    const url = new URL(request.url);
    if (url.pathname === "/mcp") {
      const response = await mcp(request, peer);
      response.headers.set("x-robots-tag", "noindex, nofollow");
      return response;
    }
    const publicPaths = ["/", "/help/alice", "/en/", "/en/help/alice"];
    const indexable = publicPaths.includes(url.pathname);
    const escape = (text: string) =>
      text
        .replaceAll("&", "&amp;")
        .replaceAll('"', "&quot;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
    if (["GET", "HEAD"].includes(request.method)) {
      const normalized =
        url.pathname === "/en"
          ? "/en/"
          : ["/help/alice/", "/en/help/alice/"].includes(url.pathname)
            ? url.pathname.slice(0, -1)
            : null;
      if (normalized)
        return new Response(null, {
          status: 308,
          headers: {
            ...headers,
            location: `${publicUrl}${normalized}${url.search}`,
          },
        });
      if (url.pathname === "/robots.txt" || url.pathname === "/sitemap.xml") {
        const sitemap = url.pathname === "/sitemap.xml";
        // Private pages remain crawlable so crawlers can see noindex. Authentication
        // protects data; robots.txt is not an access-control mechanism.
        const text = sitemap
          ? `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${publicPaths.map((route) => `<url><loc>${escape(publicUrl + route)}</loc></url>`).join("")}</urlset>`
          : `User-agent: *\nAllow: /\n\nSitemap: ${publicUrl}/sitemap.xml\n`;
        return new Response(request.method === "HEAD" ? null : text, {
          headers: {
            ...headers,
            "content-type": sitemap
              ? "application/xml; charset=utf-8"
              : "text/plain; charset=utf-8",
            "cache-control": "public, max-age=300",
          },
        });
      }
    }
    if (url.pathname === "/healthz" && request.method === "GET") {
      try {
        await model.pool.query("SELECT 1");
        return json(200, {
          ok: true,
          name: "icloud-mcp-hub",
          database: "connected",
        });
      } catch {
        return json(503, { ok: false });
      }
    }
    if (!url.pathname.startsWith("/api/")) {
      if (request.method !== "GET" && request.method !== "HEAD")
        return json(405, { error: { code: "METHOD_NOT_ALLOWED" } });
      const directory = options.staticDirectory ?? path.resolve("dist/public");
      let file = "index.html";
      if (indexable) {
        file = `pages/${url.pathname === "/" ? "index" : url.pathname.replace(/^\/|\/$/gu, "").replaceAll("/", "-")}.html`;
      } else if (
        ["/favicon.svg", "/social-preview.png", "/plugin-icon.png"].includes(
          url.pathname,
        )
      ) {
        file = url.pathname.slice(1);
      } else if (url.pathname.startsWith("/assets/")) {
        if (
          !/^\/assets\/[a-zA-Z0-9_.-]+\.(?:js|css|woff2?|png|webp|svg)$/u.test(
            url.pathname,
          )
        )
          return json(404, { error: { code: "NOT_FOUND" } });
        file = url.pathname.slice(1);
      } else if (
        ![
          "/",
          "/login",
          "/register",
          "/overview",
          "/connection",
          "/services",
          "/agent",
          "/settings",
          "/help/alice",
        ].includes(url.pathname)
      ) {
        return json(404, { error: { code: "NOT_FOUND" } });
      }
      try {
        const bytes = await readFile(path.join(directory, file));
        const html = path.extname(file) === ".html";
        let content: typeof bytes | string = bytes;
        if (html) {
          content = bytes
            .toString("utf8")
            .replaceAll("https://hub-public-origin.invalid", escape(publicUrl));
          if (indexable) {
            const verification = [
              options.googleSiteVerification
                ? `<meta name="google-site-verification" content="${escape(options.googleSiteVerification)}" />`
                : "",
              options.yandexVerification
                ? `<meta name="yandex-verification" content="${escape(options.yandexVerification)}" />`
                : "",
            ].join("");
            content = content.replace("</head>", `${verification}</head>`);
          }
          if (!indexable) {
            const titles: Record<string, string> = {
              "/login": "Вход",
              "/register": "Регистрация",
              "/overview": "Личный кабинет",
              "/connection": "Аккаунт Apple",
              "/services": "Функции",
              "/agent": "Подключение агента",
              "/settings": "Настройки",
            };
            content = content
              .replace(
                /<title>[^<]*<\/title>/u,
                `<title>${titles[url.pathname] ?? "Личный кабинет"} | iCloud MCP Hub</title>`,
              )
              .replace(
                "</head>",
                '<meta name="robots" content="noindex, nofollow" /></head>',
              );
          }
        }
        const extension = path.extname(file);
        const type =
          (
            {
              ".html": "text/html; charset=utf-8",
              ".js": "text/javascript; charset=utf-8",
              ".css": "text/css; charset=utf-8",
              ".svg": "image/svg+xml",
              ".png": "image/png",
              ".webp": "image/webp",
              ".woff2": "font/woff2",
              ".woff": "font/woff",
            } as Record<string, string>
          )[extension] ?? "application/octet-stream";
        return new Response(request.method === "HEAD" ? null : content, {
          headers: {
            ...headers,
            "x-robots-tag":
              indexable || !html ? "index, follow" : "noindex, nofollow",
            "content-type": type,
            "cache-control": html
              ? "no-store"
              : !file.startsWith("assets/")
                ? "public, max-age=300"
                : "public, max-age=31536000, immutable",
          },
        });
      } catch {
        return json(404, { error: { code: "NOT_FOUND" } });
      }
    }

    try {
      const mutating = !["GET", "HEAD"].includes(request.method);
      if (mutating && request.headers.get("origin") !== publicUrl)
        throw new ApiError(403, "INVALID_ORIGIN");
      const route = `${request.method} ${url.pathname}`;
      if (
        route === "POST /api/auth/register" ||
        route === "POST /api/auth/login"
      ) {
        if (!limiter.allow(peer)) throw new ApiError(429, "TOO_MANY_REQUESTS");
        const data = await body(
          request,
          z.object({ email, password, name: name.optional() }).strict(),
        );
        if (route.endsWith("register") && !data.name)
          throw new ApiError(400, "INVALID_INPUT");
        const result = route.endsWith("register")
          ? await model.register(data.name!, data.email, data.password)
          : await model.login(data.email, data.password);
        return json(
          route.endsWith("register") ? 201 : 200,
          {
            user: result.user,
            csrf: csrfToken(result.session, options.csrfKey),
            mcpUrl: `${publicUrl}/mcp`,
            ...(await model.dashboard(result.user.id)),
          },
          { "set-cookie": cookie(result.session, 7 * 24 * 3600) },
        );
      }

      const secret = getSession(request);
      const user = await model.session(secret);
      if (!user) throw new ApiError(401, "AUTH_REQUIRED");
      if (mutating) {
        if (!mutationLimiter.allow(user.id))
          throw new ApiError(429, "TOO_MANY_REQUESTS");
        if (
          !equalSecret(
            request.headers.get("x-csrf-token") ?? "",
            csrfToken(secret, options.csrfKey),
          )
        )
          throw new ApiError(403, "INVALID_CSRF");
      }
      const dashboard = async () =>
        json(200, {
          user,
          csrf: csrfToken(secret, options.csrfKey),
          mcpUrl: `${publicUrl}/mcp`,
          ...(await model.dashboard(user.id)),
        });
      switch (route) {
        case "GET /api/me":
          return dashboard();
        case "POST /api/auth/logout":
          await model.logout(secret);
          return json(200, { ok: true }, { "set-cookie": cookie("", 0) });
        case "POST /api/auth/logout-others":
          await model.logoutOthers(user.id, secret);
          return json(200, { ok: true });
        case "POST /api/apple/connect": {
          if (!appleLimiter.allow(user.id))
            throw new ApiError(429, "TOO_MANY_REQUESTS");
          const input = await body(
            request,
            z
              .object({
                email,
                mailEmail: email.optional(),
                password: z.string().regex(/^[a-zA-Z]{4}(?:-[a-zA-Z]{4}){3}$/u),
                services,
                timezone: z
                  .string()
                  .max(80)
                  .refine((zone) => {
                    try {
                      new Intl.DateTimeFormat("en", { timeZone: zone });
                      return true;
                    } catch {
                      return false;
                    }
                  }),
              })
              .strict(),
          );
          await model.connect(user.id, input);
          return dashboard();
        }
        case "PUT /api/apple/permissions": {
          const input = await body(
            request,
            z.object({ services, permissions: permissionSchema }).strict(),
          );
          await model.permissions(user.id, input.services, input.permissions);
          return dashboard();
        }
        case "DELETE /api/apple":
          await model.disconnect(user.id);
          return dashboard();
        case "POST /api/tokens": {
          const result = await model.issueToken(user.id);
          return json(201, {
            ...(await model.dashboard(user.id)),
            secret: result.secret,
          });
        }
        case "DELETE /api/tokens/current":
          await model.revokeToken(user.id);
          return dashboard();
        case "PATCH /api/account": {
          const input = await body(request, z.object({ name }).strict());
          const next = await model.profile(user.id, input.name);
          return json(200, { user: next });
        }
        case "PUT /api/account/password": {
          const input = await body(
            request,
            z
              .object({
                currentPassword: z.string().min(1).max(128),
                newPassword: password,
              })
              .strict(),
          );
          await model.changePassword(
            user.id,
            input.currentPassword,
            input.newPassword,
          );
          return json(200, { ok: true }, { "set-cookie": cookie("", 0) });
        }
        case "DELETE /api/account": {
          const input = await body(
            request,
            z.object({ password: z.string().min(1).max(128) }).strict(),
          );
          await model.deleteAccount(user.id, input.password);
          return json(200, { ok: true }, { "set-cookie": cookie("", 0) });
        }
        default:
          throw new ApiError(404, "NOT_FOUND");
      }
    } catch (error) {
      if (error instanceof ApiError)
        return json(error.status, {
          error: {
            code: error.code,
            ...(error.details ? { details: error.details } : {}),
          },
        });
      if (error instanceof Error && error.message === "AUTH_BUSY")
        return json(429, { error: { code: "TOO_MANY_REQUESTS" } });
      structuredLog("portal_request_failed", { route: url.pathname });
      return json(500, { error: { code: "INTERNAL_ERROR" } });
    }
  };
}
