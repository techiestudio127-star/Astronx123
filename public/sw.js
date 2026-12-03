/*
 * KrishiMitra AI Service Worker (safe passthrough).
 *
 * Purpose: enable PWA installability (Chrome's install criteria) WITHOUT any
 * caching. Every request goes straight to the network, so this worker can
 * never serve stale content in development or production.
 *
 * On activate it also cleans up caches left behind by any older, cache-first
 * version of this worker.
 */
const LEGACY_CACHE_PREFIX = "krishimitra-";

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith(LEGACY_CACHE_PREFIX))
            .map((k) => caches.delete(k))
        );
      } catch {
        /* noop */
      }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith(LEGACY_CACHE_PREFIX))
            .map((k) => caches.delete(k))
        );
        const clients = await self.clients.matchAll({ type: "window" });
        clients.forEach((client) => {
          if (client.url && client.url.startsWith(self.location.origin)) {
            client.navigate(client.url).catch(() => undefined);
          }
        });
      } catch {
        /* noop */
      }
      await self.clients.claim();
    })()
  );
});

// Network passthrough only: GET navigations and assets are never cached.
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  // Pass through without touching the cache storage.
  event.respondWith(fetch(req));
});
