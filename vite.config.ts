import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import * as fs from "node:fs"
import * as path from "node:path"
import { fileURLToPath } from "node:url"
import { defineConfig, type Plugin } from "vite"
import { VitePWA } from "vite-plugin-pwa"

const rootDir = fileURLToPath(new URL(".", import.meta.url))

function appBase(): string {
  const raw = process.env.VITE_BASE?.trim() || "./"
  if (raw === "." || raw === "./") return "./"
  return raw.endsWith("/") ? raw : `${raw}/`
}

function pagesFallback(): Plugin {
  let outDir = path.resolve(rootDir, "dist")
  return {
    name: "pages-fallback",
    apply: "build",
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    closeBundle() {
      const segments = Number(process.env.VITE_PAGES_SEGMENTS ?? "1")
      const keep = Number.isFinite(segments) && segments >= 0 ? Math.floor(segments) : 1
      const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Jobsite</title>
    <style>
      body { margin: 0; font-family: "Segoe UI", Roboto, sans-serif; background: #f4f0e6; color: #1a1814; }
      p { padding: 1.5rem; font-size: 1.05rem; }
    </style>
    <script>
      (function () {
        var keep = ${keep}
        var parts = location.pathname.split("/").filter(Boolean)
        var base = "/" + parts.slice(0, keep).join("/")
        if (base.charAt(base.length - 1) !== "/") base += "/"
        var rest = parts.slice(keep).join("/")
        location.replace(location.origin + base + (rest ? "#/" + rest : "#/"))
      })()
    </script>
  </head>
  <body>
    <p>Opening Jobsite…</p>
  </body>
</html>
`
      fs.mkdirSync(outDir, { recursive: true })
      fs.writeFileSync(path.join(outDir, "404.html"), html)
    },
  }
}

export default defineConfig({
  base: appBase(),
  plugins: [
    react(),
    tailwindcss(),
    pagesFallback(),
    VitePWA({
      registerType: "autoUpdate",
      includeAssets: ["favicon.ico", "favicon-16x16.png", "favicon-32x32.png", "apple-touch-icon.png", "icons/*.png"],
      manifest: {
        name: "Jobsite",
        short_name: "Jobsite",
        description: "Jobs, punch lists, and field notes for contractors.",
        theme_color: "#1a1814",
        background_color: "#f4f0e6",
        display: "standalone",
        start_url: "./",
        scope: "./",
        lang: "en",
        icons: [
          { src: "icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
          { src: "icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
          { src: "icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
        ],
      },
      workbox: {
        cacheId: "jobsite-v6",
        globPatterns: ["**/*.{js,css,html,svg,png,ico,woff2,webmanifest}"],
        // Hash routes keep the document at the site root, where relative
        // assets resolve. An empty allowlist stops the service worker from
        // serving index.html at a deep path (which would break ./assets).
        // 404.html sends those paths back to a hash URL.
        navigateFallbackAllowlist: [],
      },
    }),
  ],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 43123,
  },
  preview: {
    host: "0.0.0.0",
    port: 43123,
  },
})
