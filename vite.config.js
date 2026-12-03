import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import site from "./src/site.config.js";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Injects SEO / social tags built from src/site.config.js, and emits robots.txt + sitemap.xml. */
function siteMeta() {
  const url = site.url.replace(/\/$/, "");
  const abs = (p) => (url ? `${url}/${p}` : "");
  return {
    name: "site-meta",
    transformIndexHtml(html, ctx) {
      // Strict CSP only in the production build (the dev server needs inline scripts and a websocket).
      const csp = ctx.server
        ? []
        : [
            `<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'none'" />`,
          ];
      const tags = [
        ...csp,
        `<meta name="description" content="${esc(site.description)}" />`,
        `<meta name="theme-color" content="${site.themeColor}" />`,
        `<meta name="author" content="${esc(site.author.name || site.name)}" />`,
        `<meta property="og:type" content="website" />`,
        `<meta property="og:site_name" content="${esc(site.name)}" />`,
        `<meta property="og:locale" content="${site.locale}" />`,
        `<meta property="og:title" content="${esc(site.name)} — ${esc(site.tagline)}" />`,
        `<meta property="og:description" content="${esc(site.description)}" />`,
        `<meta name="twitter:card" content="summary_large_image" />`,
        `<meta name="twitter:title" content="${esc(site.name)} — ${esc(site.tagline)}" />`,
        `<meta name="twitter:description" content="${esc(site.description)}" />`,
      ];
      if (url) {
        tags.push(
          `<link rel="canonical" href="${url}/" />`,
          `<meta property="og:url" content="${url}/" />`,
          `<meta property="og:image" content="${abs("og-image.jpg")}" />`,
          `<meta property="og:image:width" content="1200" />`,
          `<meta property="og:image:height" content="630" />`,
          `<meta property="og:image:alt" content="Horizontal Memory : un homme assis au milieu de traits de lumière peints en pose longue, avec le titre du site sur fond noir." />`,
          `<meta name="twitter:image" content="${abs("og-image.jpg")}" />`,
        );
      }
      const ld = {
        "@context": "https://schema.org",
        "@type": "WebApplication",
        name: site.name,
        description: site.description,
        applicationCategory: "LifestyleApplication",
        operatingSystem: "Any",
        inLanguage: site.lang,
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" },
        ...(url ? { url: `${url}/` } : {}),
        ...(site.author.name ? { author: { "@type": "Person", name: site.author.name } } : {}),
      };
      tags.push(`<script type="application/ld+json">${JSON.stringify(ld)}</script>`);
      return html.replace("<!--SITE_META-->", tags.join("\n    "));
    },
    generateBundle() {
      this.emitFile({
        type: "asset",
        fileName: "robots.txt",
        source: `User-agent: *\nAllow: /\n${url ? `\nSitemap: ${url}/sitemap.xml\n` : ""}`,
      });
      if (url) {
        this.emitFile({
          type: "asset",
          fileName: "sitemap.xml",
          source:
            `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
            `  <url><loc>${url}/</loc><lastmod>${site.lastUpdated}</lastmod></url>` +
            `\n</urlset>\n`,
        });
      }
    },
  };
}

/** After the build: inject the exact list of emitted files into the service worker (offline precache),
 *  and derive its cache version from their content so every deploy invalidates the old cache. */
function swPrecache() {
  const walk = (dir, base = dir) =>
    fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
      const p = path.join(dir, e.name);
      return e.isDirectory() ? walk(p, base) : [path.relative(base, p).split(path.sep).join("/")];
    });
  return {
    name: "sw-precache",
    apply: "build",
    writeBundle(options) {
      const dir = options.dir;
      const swPath = path.join(dir, "sw.js");
      if (!fs.existsSync(swPath)) return;
      const files = walk(dir).filter(
        (f) =>
          !/^(sw\.js|_headers|robots\.txt|sitemap\.xml|og-image\.jpg)$/.test(f) &&
          !f.startsWith("mediapipe/") &&
          !f.startsWith("screenshots/") &&
          !f.endsWith(".DS_Store"),
      );
      const hash = crypto.createHash("sha1");
      files.sort().forEach((f) => hash.update(f).update(fs.readFileSync(path.join(dir, f))));
      const source = fs.readFileSync(swPath, "utf8");
      const marker = /\/\*__PRECACHE__\*\/\s*\[\]/;
      // Without the list the app would silently stop working offline: fail the build instead.
      if (!marker.test(source)) throw new Error("sw.js: precache marker not found");
      const sw = source.replace(marker, JSON.stringify(files)).replace("__BUILD__", hash.digest("hex").slice(0, 10));
      fs.writeFileSync(swPath, sw);
    },
  };
}

export default defineConfig({
  // Relative base: works at the root of a domain AND under /repo-name/ on GitHub Pages.
  base: "./",
  plugins: [react(), tailwindcss(), siteMeta(), swPrecache()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "src") } },
  build: { target: "es2022", chunkSizeWarningLimit: 1200 },
});
