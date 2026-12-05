import sharp from "sharp";
import { mkdir } from "node:fs/promises";

await mkdir("web/src/generated", { recursive: true });
const images = [
  "alice-new-plugin",
  "alice-open-plugins",
  "alice-bearer-important",
  "apple-app-password-settings",
  "apple-app-password-create",
  "hub-apple-connection",
];
await Promise.all(
  images.map((name) =>
    sharp(`web/src/assets/${name}.png`)
      .webp({ quality: 88, effort: 6 })
      .toFile(`web/src/generated/${name}.webp`),
  ),
);

// Reuse the redacted, real product screenshot for link previews.
await mkdir("web/public", { recursive: true });
await sharp("web/src/assets/alice-open-plugins.png")
  .resize(1200, 630, { fit: "contain", background: "#f5f5f7" })
  .png({ compressionLevel: 9 })
  .toFile("web/public/social-preview.png");
