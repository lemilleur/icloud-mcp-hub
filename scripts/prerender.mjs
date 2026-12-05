import { build } from "vite";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CloudIcon } from "@phosphor-icons/react";
import sharp from "sharp";

await writeFile(
  "dist/public/favicon.svg",
  renderToStaticMarkup(
    createElement(CloudIcon, {
      size: 64,
      color: "#0071e3",
      weight: "fill",
      xmlns: "http://www.w3.org/2000/svg",
    }),
  ),
);

const icon = renderToStaticMarkup(
  createElement(CloudIcon, {
    size: 384,
    color: "#0071e3",
    weight: "fill",
    xmlns: "http://www.w3.org/2000/svg",
  }),
);
await sharp(Buffer.from(icon))
  .resize(512, 512, { fit: "contain", background: "#f5f5f7" })
  .png()
  .toFile("dist/public/plugin-icon.png");

await build({
  build: {
    ssr: "src/prerender.tsx",
    outDir: "../dist/prerender",
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "render.mjs" } },
  },
});
const {
  render,
  publicPaths,
  pageMetadata,
  publicOriginPlaceholder: origin,
} = await import("../dist/prerender/render.mjs");
const template = await readFile("dist/public/index.html", "utf8");
const escape = (text) =>
  text
    .replaceAll("&", "&amp;")
    .replaceAll('"', "&quot;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
for (const route of publicPaths) {
  const meta = pageMetadata(route);
  const canonical = `${origin}${route}`;
  const structured = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${origin}/#publisher`,
        name: "WebCreww",
        url: "https://github.com/lemilleur/icloud-mcp-hub",
      },
      {
        "@type": "WebSite",
        "@id": `${origin}/#website`,
        name: "iCloud MCP Hub",
        url: `${origin}/`,
        publisher: { "@id": `${origin}/#publisher` },
      },
      {
        "@type": "WebPage",
        "@id": canonical,
        url: canonical,
        name: meta.title,
        description: meta.description,
        inLanguage: meta.language,
        isPartOf: { "@id": `${origin}/#website` },
        about: {
          "@type": "SoftwareApplication",
          name: "iCloud MCP Hub",
          applicationCategory: "ProductivityApplication",
          operatingSystem: "Web",
          url: `${origin}/`,
        },
      },
    ],
  };
  if (route.endsWith("/help/alice"))
    structured["@graph"].push({
      "@type": "BreadcrumbList",
      itemListElement: [
        {
          "@type": "ListItem",
          position: 1,
          name: "iCloud MCP Hub",
          item: `${origin}${meta.language === "en" ? "/en/" : "/"}`,
        },
        {
          "@type": "ListItem",
          position: 2,
          name:
            meta.language === "ru"
              ? "Подключение к Алисе AI"
              : "Connect to Alice AI",
          item: canonical,
        },
      ],
    });
  const tags = `
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="${canonical}" />
    <link rel="alternate" hreflang="ru" href="${origin}${meta.alternateRu}" />
    <link rel="alternate" hreflang="en" href="${origin}${meta.alternateEn}" />
    <link rel="alternate" hreflang="x-default" href="${origin}${meta.alternateRu}" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="iCloud MCP Hub" />
    <meta property="og:title" content="${escape(meta.title)}" />
    <meta property="og:description" content="${escape(meta.description)}" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:locale" content="${meta.language === "ru" ? "ru_RU" : "en_US"}" />
    <meta property="og:image" content="${origin}/social-preview.png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="iCloud MCP Hub: ${meta.language === "ru" ? "плагин iCloud для Алисы AI" : "iCloud plugin for Alice AI"}" />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(structured).replaceAll("<", "\\u003c")}</script>`;
  const html = template
    .replace('lang="ru"', `lang="${meta.language}"`)
    .replace(/<title>[^<]*<\/title>/u, `<title>${escape(meta.title)}</title>`)
    .replace(
      /<meta\s+name="description"\s+content="[^"]*"\s*\/>/u,
      `<meta name="description" content="${escape(meta.description)}" />`,
    )
    .replace("</head>", `${tags}\n</head>`)
    .replace('<div id="root"></div>', `<div id="root">${render(route)}</div>`);
  const target = `dist/public/pages/${route === "/" ? "index" : route.replace(/^\/|\/$/gu, "").replaceAll("/", "-")}.html`;
  await mkdir(path.dirname(target), { recursive: true });
  await writeFile(target, html);
}
