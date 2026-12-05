# Search and the Alice AI plugin catalog

[Русский](seo.md) · [English](seo.en.md) · [Home](../README.en.md)

## Public pages

Russian is the default at `/` and `/help/alice`. English equivalents are `/en/` and `/en/help/alice`. The landing page describes iCloud calendars, contacts, mail, permissions and setup. The guide retains screenshots and copy buttons.

`npm run build` converts screenshots to WebP and pre-renders public HTML from the same React components as the client. Text and links are available without JavaScript; interactive controls become available after hydration. The authenticated dashboard remains client-rendered.

Public pages include unique titles/descriptions, canonical URLs, hreflang, Open Graph, an icon and WebSite/WebPage/SoftwareApplication structured data. No fabricated ratings or ranking guarantees are included. Canonical, sitemap and MCP URLs use runtime `PUBLIC_URL`, so Docker builds do not require a production domain.

`/robots.txt` allows crawling and points to `/sitemap.xml`, which lists only the four public pages. Login, registration, account pages, API and MCP responses carry `X-Robots-Tag: noindex, nofollow`; private HTML includes a robots meta tag too. These routes remain crawlable so crawlers can read noindex. Authentication protects private data. Unknown routes return 404.

## Search owner setup

1. Add `https://apple.webcreww.ru/` in [Yandex Webmaster](https://webmaster.yandex.ru/) and [Google Search Console](https://search.google.com/search-console/).
2. Choose HTML meta verification. Set only the tag's `content` value in EasyPanel as `YANDEX_SITE_VERIFICATION` or `GOOGLE_SITE_VERIFICATION`. Restart the app and verify ownership. DNS verification is an alternative.
3. Submit `https://apple.webcreww.ru/sitemap.xml` and request a crawl of the landing page and guide.
4. Check indexing, selected canonical, mobile rendering and crawl errors. Monitor actual impressions, queries and clicks. Analytics trackers are not installed automatically.

Publishing SEO changes does not establish ownership, submit pages or prove indexing. Those actions require the owner's search accounts. Submission does not guarantee indexing or search positions.

The landing page targets iCloud for Alice AI, iCloud calendar integration and the iCloud plugin. The guide targets setup and authorization questions. Avoid duplicate doorway pages for keyword variations. New articles should solve distinct problems with verified examples.

## Plugin catalog application materials

This is an **Alice AI MCP plugin**, not a voice skill for a smart speaker. Users can add it manually; this does not mean it is listed in the official catalog. Follow the current application link in [Yandex's documentation](https://alice.yandex.ru/support/ru/assistant/chat/plugins.html). Yandex decides whether to list it. **No application has been submitted by this change.**

- Name: `iCloud MCP Hub`; developer: `WebCreww`.
- Website: `https://apple.webcreww.ru/`.
- Guide: `https://apple.webcreww.ru/help/alice`.
- MCP endpoint: `https://apple.webcreww.ru/mcp`.
- Transport: `Streamable HTTP`.
- Authentication: personal API token, header `Authorization`, template `Bearer {token}`.
- PNG icon, 512 × 512: `https://apple.webcreww.ru/plugin-icon.png`.
- Source: `https://github.com/lemilleur/icloud-mcp-hub`, MIT.
- Description: “iCloud calendars, contacts and mail: view and create events, find contacts, read and send mail. Changes and deletion require enabled permissions.”

The owner supplies their contact email and other requested details. Never publish real Apple credentials or personal MCP tokens in application materials. If review access is required, use a separate test account with fictional data and revoke its token afterwards. Check outstanding items in the [security review](security-review.en.md), including the live Alice → MCP → iCloud acceptance test, before promotion.

## Checks

For a local preview without a database, run `node scripts/preview-public.mjs` and open `http://127.0.0.1:8790`. Account operations are unavailable in this preview.

After deployment, verify public pages without JavaScript, response headers and raw HTML, runtime canonicals without query strings, reciprocal language links, and screenshots. `/api/me` and `/mcp` must reject unauthenticated access. Rebuild after content changes because public HTML is produced at build time.
