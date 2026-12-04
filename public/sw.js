/*
 * KrishiMitra AI service worker (km-v7).
 *
 * Safe PWA worker designed so it can NEVER serve a broken/stale app:
 *   - install:  skipWaiting() so a new worker takes over immediately and
 *               stale caches are purged on the very same visit. Core shell
 *               is precached with an individual catch per asset.
 *   - activate: delete every older cache (km-* / krishimitra-*), enable
 *               navigation preload when available, claim all clients.
 *   - fetch:    HTML navigations are STRICTLY network-first (no artificial
 *               timeout); the cache is used ONLY when the network genuinely
 *               fails (offline). Static assets are cached ONLY when the
 *               response is explicitly immutable (cache-control: immutable) -
 *               dev bundles are "no-store", so they are always fetched fresh
 *               and can never poison the app with an outdated bundle.
 *   - message:  { type: "SKIP_WAITING" } also activates a waiting worker.
 *
 * Nothing in this worker may ever throw into the page's fetch chain.
 */

const VERSION = "km-v7";
const RUNTIME_CACHE = `km-runtime-${VERSION}`;

const PRECACHE_URLS = [
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/icon-96.png",
  "/favicon-32.png",
];

self.addEventListener("install", (event) => {
  // Take over as soon as the new worker is ready - the activate handler
  // then wipes every older cache on this same visit.
  self.skipWaiting();
  event.waitUntil(
    (async () => {
      try {
        const cache = await caches.open(RUNTIME_CACHE);
        await Promise.all(
          PRECACHE_URLS.map((url) =>
            cache
              .add(new Request(url, { cache: "reload" }))
              .catch(() => {
                /* optional asset missing - skip it, install must not fail */
              })
          )
        );
      } catch {
        /* precache is best-effort */
      }
    })()
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      if (self.registration.navigationPreload) {
        try {
          await self.registration.navigationPreload.enable();
        } catch {
          /* navigation preload is optional */
        }
      }
      try {
        const keys = await caches.keys();
        await Promise.all(
          keys
            .filter((k) => k.startsWith("km-") || k.startsWith("krishimitra-"))
            .filter((k) => k !== RUNTIME_CACHE)
            .map((k) => caches.delete(k))
        );
      } catch {
        /* cleanup is best-effort */
      }
      await self.clientsClaim();
    })()
  );
});

self.addEventListener("message", (event) => {
  try {
    if (event.data && event.data.type === "SKIP_WAITING") {
      self.skipWaiting();
    }
  } catch {
    /* noop */
  }
});

function isStaticAsset(url) {
  return (
    url.pathname.startsWith("/_next/static/") ||
    url.pathname.startsWith("/icon-") ||
    url.pathname.startsWith("/favicon-") ||
    url.pathname === "/manifest.webmanifest" ||
    url.pathname === "/logo.svg"
  );
}

/** A response may only be CACHED when it is explicitly immutable. */
function isCacheable(response) {
  if (!response || !response.ok) return false;
  const cc = (response.headers.get("cache-control") || "").toLowerCase();
  return cc.includes("immutable") && !cc.includes("no-store");
}

function offlineResponse() {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>KrishiMitra AI - Offline</title><style>body{font-family:system-ui,-apple-system,sans-serif;margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f4faf4;color:#1e6b3a;text-align:center;padding:1rem}main{max-width:22rem}h1{font-size:1.25rem;margin:0 0 .5rem}p{color:#555;font-size:.9rem;line-height:1.6;margin:.25rem 0}</style></head><body><main><h1>KrishiMitra AI</h1><p>You are offline. Check your internet connection and try again.</p><p>ನೀವು ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದೀರಿ. ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ.</p><p>आप ऑफ़लाइन हैं. इंटरनेट कनेक्शन जांचें.</p></main></body></html>`,
    {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
      },
    }
  );
}

/*
 * HTML navigations: STRICTLY network-first. The cache is touched only when
 * the network genuinely fails (offline / connection refused) - never on a
 * timeout, so a slow server can never make us serve an outdated app shell
 * that references chunks which no longer exist.
 */
async function handleNavigation(request, preloadResponse) {
  let network = null;
  try {
    // Navigation preload hands us the response directly - use it as-is.
    // (fetch(preloadResponse) would coerce the Response to the URL
    // "[object Response]" and break every navigation.)
    const preload = preloadResponse ? await preloadResponse.catch(() => null) : null;
    network = preload || (await fetch(request));
    if (network && network.ok) {
      // Cache the HTML shell only when it says it may be stored (prod),
      // and always without blocking the response.
      const cc = (network.headers.get("cache-control") || "").toLowerCase();
      if (!cc.includes("no-store")) {
        caches
          .open(RUNTIME_CACHE)
          .then((cache) => cache.put(request, network.clone()).catch(() => {}))
          .catch(() => {});
      }
      return network;
    }
    if (network) return network; // 404/500 etc. - browser default handling
  } catch {
    /* network failed (offline) - fall through to cache */
  }

  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached =
      (await cache.match(request, { ignoreSearch: true }).catch(() => null)) ||
      (await cache.match("/").catch(() => null));
    if (cached) return cached;
  } catch {
    /* cache read failed - fall through to the offline page */
  }
  return offlineResponse();
}

/*
 * Core static assets: immutable responses (hashed prod bundles, icons) use
 * stale-while-revalidate. Everything else (dev bundles, no-store) always
 * goes to the network so the app can never run outdated code.
 */
async function staticAsset(request) {
  try {
    const cache = await caches.open(RUNTIME_CACHE);
    const cached = await cache.match(request).catch(() => null);
    if (cached && isCacheable(cached)) {
      fetch(request)
        .then((res) => {
          if (isCacheable(res)) cache.put(request, res.clone()).catch(() => {});
        })
        .catch(() => {});
      return cached;
    }
    const res = await fetch(request);
    if (isCacheable(res)) cache.put(request, res.clone()).catch(() => {});
    return res;
  } catch {
    try {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = await cache.match(request).catch(() => null);
      if (cached) return cached; // offline - better than nothing
    } catch {
      /* noop */
    }
    return Response.error();
  }
}

/* Everything else same-origin: network, fall back to cache when offline. */
async function networkFallbackCache(request) {
  try {
    const res = await fetch(request);
    return res;
  } catch {
    try {
      const cache = await caches.open(RUNTIME_CACHE);
      const cached = await cache.match(request);
      if (cached) return cached;
    } catch {
      /* noop */
    }
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;

  // Let the browser handle non-GET and cross-origin traffic untouched.
  if (request.method !== "GET") return;

  let url;
  try {
    url = new URL(request.url);
  } catch {
    return;
  }
  if (url.origin !== self.location.origin) return;
  // The worker script itself must always come from the network.
  if (url.pathname === "/sw.js") return;

  let handled = null;
  try {
    if (request.mode === "navigate") {
      handled = handleNavigation(request, event.preloadResponse);
    } else if (isStaticAsset(url)) {
      handled = staticAsset(request);
    } else {
      handled = networkFallbackCache(request);
    }
  } catch {
    handled = null; // unexpected setup error -> browser default behaviour
  }

  // Never throw into the fetch chain: fall back to a plain network fetch.
  if (handled) {
    event.respondWith(handled.catch(() => fetch(request)));
  }
});
