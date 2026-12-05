// Sahayog AI - Progressive Web App Service Worker
const CACHE_VERSION = "v2";
const SHELL_CACHE = `sahayog-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `sahayog-static-${CACHE_VERSION}`;
const TILE_CACHE = `sahayog-tiles-${CACHE_VERSION}`;
const PUBLIC_SWR_CACHE = `sahayog-public-swr-${CACHE_VERSION}`;
const PUBLIC_ALERTS_CACHE = `sahayog-public-alerts-${CACHE_VERSION}`;

const ACTIVE_CACHES = [
  SHELL_CACHE,
  STATIC_CACHE,
  TILE_CACHE,
  PUBLIC_SWR_CACHE,
  PUBLIC_ALERTS_CACHE,
];

const MAX_STATIC_ENTRIES = 120;
const MAX_TILE_ENTRIES = 120;

const PRECACHE_URLS = [
  "/",
  "/offline",
  "/alerts",
  "/citizen/report",
  "/manifest.webmanifest",
  "/icon-192.png",
  "/icon-512.png",
  "/apple-touch-icon.png",
  "/favicon.ico",
];

const PUBLIC_SWR_PATHS = [
  "/api/v1/public/safety-tips",
  "/api/v1/public/emergency-contacts",
];

const PUBLIC_NETWORK_FIRST_PATHS = [
  "/api/v1/public/alerts",
  "/api/v1/public/stats",
  "/api/v1/public/map",
];

const SAFE_SHELL_PAGES = new Set([
  "/",
  "/offline",
  "/alerts",
  "/about",
  "/privacy",
  "/citizen/report",
]);

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    for (let i = 0; i < excess; i++) {
      await cache.delete(keys[i]);
    }
  } catch {
    // Ignore storage trim errors
  }
}

function isStaticAssetRequest(url) {
  if (url.origin !== self.location.origin) {
    return (
      url.hostname.includes("fonts.googleapis.com") ||
      url.hostname.includes("fonts.gstatic.com")
    );
  }
  return (
    url.pathname.startsWith("/_next/static/") ||
    /\.(?:js|css|woff2?|ttf|eot|png|jpg|jpeg|svg|webp|ico)$/i.test(url.pathname)
  );
}

function isMapTileRequest(url) {
  return (
    url.hostname === "tile.openstreetmap.org" ||
    url.hostname.endsWith(".tile.openstreetmap.org")
  );
}

function matchesAnyPath(pathname, prefixes) {
  return prefixes.some((prefix) => pathname.startsWith(prefix));
}

async function cacheFirst(request, cacheName, maxEntries) {
  const cached = await caches.match(request);
  if (cached) return cached;

  const response = await fetch(request);
  if (response && (response.ok || response.type === "opaque")) {
    const cache = await caches.open(cacheName);
    await cache.put(request, response.clone());
    if (maxEntries) {
      trimCache(cacheName, maxEntries);
    }
  }
  return response;
}

async function staleWhileRevalidate(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok) {
        cache.put(request, response.clone());
      }
      return response;
    })
    .catch(() => null);

  if (cached) {
    return cached;
  }

  const networkResponse = await networkPromise;
  if (networkResponse) {
    return networkResponse;
  }

  return new Response(JSON.stringify([]), {
    status: 503,
    headers: { "Content-Type": "application/json" },
  });
}

async function networkFirstWithCache(request, cacheName) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response && response.ok) {
      await cache.put(request, response.clone());
    }
    return response;
  } catch {
    const cached = await cache.match(request);
    if (cached) return cached;
    return new Response(JSON.stringify({ offline: true }), {
      status: 503,
      headers: { "Content-Type": "application/json" },
    });
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE).then((cache) =>
      Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          cache.add(new Request(url, { cache: "reload" })).catch(() => null)
        )
      )
    )
  );
  // Controlled update: wait until client triggers SKIP_WAITING
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keyList) =>
        Promise.all(
          keyList.map((key) => {
            if (!ACTIVE_CACHES.includes(key)) {
              return caches.delete(key);
            }
            return Promise.resolve();
          })
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (event) => {
  if (!event.data) return;

  if (event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }

  if (event.data.type === "CLEAR_USER_CACHES") {
    event.waitUntil(
      Promise.all([
        caches.delete(PUBLIC_ALERTS_CACHE),
        caches.delete(PUBLIC_SWR_CACHE),
        caches.delete(TILE_CACHE),
      ])
    );
  }
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  if (url.protocol !== "http:" && url.protocol !== "https:") return;

  // Never cache authenticated requests or non-public API endpoints
  if (request.headers.has("Authorization")) return;

  if (url.pathname.startsWith("/api/")) {
    if (matchesAnyPath(url.pathname, PUBLIC_SWR_PATHS)) {
      event.respondWith(staleWhileRevalidate(request, PUBLIC_SWR_CACHE));
      return;
    }
    if (matchesAnyPath(url.pathname, PUBLIC_NETWORK_FIRST_PATHS)) {
      event.respondWith(networkFirstWithCache(request, PUBLIC_ALERTS_CACHE));
      return;
    }
    // Authenticated or private API route: network only, zero CacheStorage
    return;
  }

  // OpenStreetMap tiles: bounded cache-first
  if (isMapTileRequest(url)) {
    event.respondWith(cacheFirst(request, TILE_CACHE, MAX_TILE_ENTRIES));
    return;
  }

  // Static JS, CSS, fonts, and images: cache-first
  if (isStaticAssetRequest(url)) {
    event.respondWith(cacheFirst(request, STATIC_CACHE, MAX_STATIC_ENTRIES));
    return;
  }

  // HTML page navigations: network-first with /offline fallback
  if (request.mode === "navigate") {
    event.respondWith(
      (async () => {
        try {
          const networkResponse = await fetch(request);
          if (
            networkResponse &&
            networkResponse.ok &&
            url.origin === self.location.origin &&
            SAFE_SHELL_PAGES.has(url.pathname)
          ) {
            const cache = await caches.open(SHELL_CACHE);
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        } catch {
          const cachedPage = await caches.match(request);
          if (cachedPage) return cachedPage;
          const offlineFallback = await caches.match("/offline");
          if (offlineFallback) return offlineFallback;
          return new Response("Offline", {
            status: 503,
            headers: { "Content-Type": "text/plain" },
          });
        }
      })()
    );
  }
});

// Push notification listener
self.addEventListener("push", (event) => {
  let data = { title: "Sahayog AI Emergency Alert", body: "Crisis update received." };
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch {
    if (event.data) {
      data.body = event.data.text();
    }
  }

  const options = {
    body: data.body,
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    vibrate: [200, 100, 200],
    data: {
      url: data.url || "/",
    },
  };

  event.waitUntil(self.registration.showNotification(data.title, options));
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const urlToOpen = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((windowClients) => {
      for (const client of windowClients) {
        if (client.url === urlToOpen && "focus" in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(urlToOpen);
      }
    })
  );
});

// Background Sync for offline crisis reports
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-crisis-reports") {
    event.waitUntil(
      self.clients.matchAll({ type: "window" }).then((windowClients) => {
        for (const client of windowClients) {
          client.postMessage({ type: "FLUSH_OFFLINE_QUEUE" });
        }
      })
    );
  }
});
