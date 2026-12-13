const CACHE = "freshfades-v4";
const MAX_ASSET_ENTRIES = 80;
const PRECACHE = [
  "/offline.html",
  "/offline.js",
  "/pwa/icon-192.png",
  "/pwa/icon-512.png",
  "/pwa/icon-maskable-512.png",
  "/pwa/apple-touch-icon.png",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(PRECACHE))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => name.startsWith("freshfades-") && name !== CACHE)
            .map((name) => caches.delete(name)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Live data and uploads are never cached or intercepted.
  if (url.pathname.startsWith("/api") || url.pathname.startsWith("/uploads")) return;

  if (request.mode === "navigate") {
    // Network only so a new release shows immediately; HTML is never cached.
    event.respondWith(
      fetch(request).catch(() => offlineFallback()),
    );
    return;
  }

  if (PRECACHE.includes(url.pathname)) {
    // Offline page script and icons: cache-first so they work with no connection.
    event.respondWith(caches.match(request).then((hit) => hit || fetch(request)));
    return;
  }

  if (url.pathname.startsWith("/assets/")) {
    // Vite's hashed files never change, so cache-first is safe.
    event.respondWith(
      caches.match(request).then(
        (hit) =>
          hit ||
          fetch(request).then((response) => {
            // An SPA fallback can answer a missing asset with index.html; never keep that.
            const type = response.headers.get("content-type") || "";
            if (response.ok && !type.includes("text/html")) {
              const copy = response.clone();
              event.waitUntil(storeAsset(request, copy));
            }
            return response;
          }),
      ),
    );
  }
});

// Cloudflare redirects /offline.html, and Chrome rejects a redirected response for a navigation, so serve a fresh copy.
async function offlineFallback() {
  const cached = await caches.match("/offline.html");
  if (!cached) return Response.error();
  return new Response(await cached.blob(), { status: 200, headers: cached.headers });
}

// Cache the asset, then drop the oldest /assets/ entries beyond the limit (keys() is oldest first).
async function storeAsset(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response);
  const keys = await cache.keys();
  const assets = keys.filter((key) => new URL(key.url).pathname.startsWith("/assets/"));
  await Promise.all(assets.slice(0, Math.max(0, assets.length - MAX_ASSET_ENTRIES)).map((key) => cache.delete(key)));
}
