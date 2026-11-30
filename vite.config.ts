// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
import { OFFLINE_ROUTES, NAVIGATION_TIMEOUT_SECONDS } from "./src/lib/pwa-policy";
import { cp } from "node:fs/promises";
import { resolve } from "node:path";

export default defineConfig({
  // Serve the app and its bundled CSS/images from the domain root on every host (Lovable, Vercel).
  vite: {
    base: "/",
    plugins: [
      VitePWA({
        strategies: "generateSW",
        filename: "sw.js",
        integration: {
          configureOptions(config, options) {
            // Nitro chooses dist/client on Lovable and .vercel/output/static on Vercel.
            options.outDir = config.environments?.["client"]?.build.outDir ?? config.build.outDir;
          },
          async beforeBuildServiceWorker(options) {
            // Nitro copies public assets after building the client environment; copy
            // them before generateSW scans so icons, OCR and PDF files are included.
            await cp(resolve("public"), resolve(options.outDir), { recursive: true });
          },
        },
        injectRegister: null,
        registerType: "autoUpdate",
        manifest: false, // Keep the existing manifest and installed app identity unchanged.
        devOptions: { enabled: false },
        workbox: {
          cacheId: "fb-maman-bebe-offline-v1",
          globPatterns: [
            "**/*.{js,mjs,css,png,jpg,jpeg,webp,svg,woff,woff2,wasm,gz,webmanifest,bcmap,ttf,pfb}",
          ],
          globIgnores: ["**/*.map"],
          maximumFileSizeToCacheInBytes: 16 * 1024 * 1024,
          // A separate cache key prevents Workbox's precache route from serving live
          // navigations cache-first. HTML always goes through NetworkFirst below.
          additionalManifestEntries: OFFLINE_ROUTES.map((url) => ({
            url: `${url}?__offline_shell=1`,
            revision: new Date().toISOString(),
          })),
          navigateFallback: null,
          cleanupOutdatedCaches: true,
          skipWaiting: true,
          clientsClaim: true,
          runtimeCaching: [
            {
              // Inline because Workbox serializes this callback into its generated worker.
              urlPattern: ({ request, url, sameOrigin }) =>
                sameOrigin &&
                (request.mode === "navigate" || request.headers.get("Accept") === "text/html") &&
                !/^\/(?:api(?:\/|$)|~oauth(?:\/|$)|auth\/callback(?:\/|$)|join(?:\/|$))/.test(
                  url.pathname,
                ) &&
                !["code", "access_token", "refresh_token", "error"].some((key) =>
                  url.searchParams.has(key),
                ),
              handler: "NetworkFirst",
              options: {
                cacheName: "fb-pages-v1",
                networkTimeoutSeconds: NAVIGATION_TIMEOUT_SECONDS,
                cacheableResponse: { statuses: [200] },
                precacheFallback: { fallbackURL: "/today?__offline_shell=1" },
                expiration: { maxEntries: 60, maxAgeSeconds: 7 * 86400 },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin &&
                /^\/assets\/.+[-.][\w-]{8,}\.(?:js|mjs|css|webp|png|jpg|svg|woff2?|wasm)$/.test(
                  url.pathname,
                ),
              handler: "CacheFirst",
              options: {
                cacheName: "fb-hashed-assets-v1",
                cacheableResponse: { statuses: [200] },
                expiration: { maxEntries: 300, maxAgeSeconds: 30 * 86400 },
              },
            },
            {
              // Product photos from stores (Amazon, Walmart…) so the shopping list shows them offline.
              urlPattern: ({ request, sameOrigin }) => !sameOrigin && request.destination === "image",
              handler: "StaleWhileRevalidate",
              options: {
                cacheName: "fb-product-images-v1",
                cacheableResponse: { statuses: [0, 200] },
                expiration: { maxEntries: 200, maxAgeSeconds: 60 * 86400, purgeOnQuotaError: true },
              },
            },
          ],
        },
      }),
    ],
  },
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
