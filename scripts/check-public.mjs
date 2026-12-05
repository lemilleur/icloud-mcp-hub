import assert from "node:assert/strict";
import { createPortalHandler } from "../dist/portal/http.js";

// Check actual build output through the production handler without a live database.
const origin = "https://public-check.example";
const handler = createPortalHandler(
  { session: async () => null },
  { publicUrl: origin, csrfKey: new Uint8Array(32) },
  async () => new Response("Unauthorized", { status: 401 }),
);
const get = (route, method = "GET") =>
  handler(
    new Request(`https://untrusted-host.example${route}`, { method }),
    "build-check",
  );
const titles = new Set();
const assets = new Set();
for (const route of ["/", "/help/alice", "/en/", "/en/help/alice"]) {
  const response = await get(route + "?source=check");
  assert.equal(response.status, 200, route);
  assert.equal(response.headers.get("x-robots-tag"), "index, follow");
  const html = await response.text();
  assert.equal(
    (html.match(/<h1[ >]/gu) ?? []).length,
    1,
    `${route}: meaningful HTML without JavaScript`,
  );
  assert.ok(html.includes(`<link rel="canonical" href="${origin}${route}"`));
  assert.ok(
    html.includes(`<html lang="${route.startsWith("/en/") ? "en" : "ru"}"`),
  );
  assert.ok(html.includes('hreflang="ru"') && html.includes('hreflang="en"'));
  assert.ok(
    !html.includes("hub-public-origin.invalid") &&
      !html.includes("untrusted-host.example"),
  );
  assert.ok(
    !html.includes(
      "Инструкция для пользователей: от регистрации до первого запроса",
    ),
  );
  const title = html.match(/<title>([^<]+)<\/title>/u)?.[1];
  assert.ok(title);
  titles.add(title);
  const json = html.match(
    /<script type="application\/ld\+json">([^<]+)<\/script>/u,
  )?.[1];
  assert.equal(JSON.parse(json)["@context"], "https://schema.org");
  assert.ok(
    route.endsWith("/help/alice")
      ? html.includes("Bearer {token}")
      : html.includes("iCloud Mail"),
  );
  for (const match of html.matchAll(/(?:src|href)="(\/assets\/[^"?]+)"/gu))
    assets.add(match[1]);
  const head = await get(route, "HEAD");
  assert.equal(head.status, 200);
  assert.equal(await head.text(), "");
}
assert.equal(titles.size, 4);
for (const asset of [
  ...assets,
  "/favicon.svg",
  "/social-preview.png",
  "/plugin-icon.png",
]) {
  const response = await get(asset);
  assert.equal(response.status, 200, asset);
  assert.ok((await response.arrayBuffer()).byteLength > 0, asset);
}
for (const route of [
  "/login",
  "/register",
  "/overview",
  "/connection",
  "/services",
  "/agent",
  "/settings",
]) {
  const response = await get(route);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("x-robots-tag"), "noindex, nofollow");
  assert.ok(
    (await response.text()).includes(
      'name="robots" content="noindex, nofollow"',
    ),
  );
}
assert.equal((await get("/api/me")).status, 401);
assert.equal((await get("/mcp")).status, 401);
assert.equal((await get("/not-a-page")).status, 404);
assert.equal((await get("/pages/index.html")).status, 404);
assert.ok(
  (await (await get("/sitemap.xml")).text()).includes(
    `${origin}/en/help/alice`,
  ),
);
assert.ok(
  (await (await get("/robots.txt")).text()).includes(`${origin}/sitemap.xml`),
);
console.log(
  `Public build checks passed: 4 rendered pages, 7 private routes, ${assets.size + 3} assets; API/MCP require authentication.`,
);
