/* LekkaLoop service worker: app shell only.
 *
 * Caches: /offline (fallback page), /icons/*, and hashed /_next/static/* assets (production only).
 * Never caches: HTML of any other page, RSC / Server Action requests, Supabase or any other API
 * response, or any non-GET request. There are no offline writes.
 */
const VERSION = "v1";
const CACHE = `lekkaloop-shell-${VERSION}`;
const OFFLINE_URL = "/offline";
const PRECACHE = [OFFLINE_URL, "/icons/icon-192.png", "/icons/icon-512.png"];
const isDev = new URL(self.location.href).searchParams.get("mode") === "dev";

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
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // Supabase and other origins: untouched

  // Page navigations: always go to the network; only when it fails show the offline page.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(async () => {
        const cached = await caches.match(OFFLINE_URL);
        return cached ?? new Response("You're offline — connect to save changes", { status: 503 });
      }),
    );
    return;
  }

  // RSC payloads, prefetches and anything carrying Next's router headers are never cached.
  if (request.headers.has("rsc") || request.headers.has("next-router-state-tree") || url.searchParams.has("_rsc")) return;

  const isImmutableAsset = !isDev && url.pathname.startsWith("/_next/static/");
  const isIcon = url.pathname.startsWith("/icons/");
  if (!isImmutableAsset && !isIcon) return;

  event.respondWith(
    caches.match(request).then(
      (hit) =>
        hit ??
        fetch(request).then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
