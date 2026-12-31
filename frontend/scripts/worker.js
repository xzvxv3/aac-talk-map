// Only build-time, same-origin public files. Never cache API or map traffic.
const assets = new Set(__FILES__);
const prefix = "talk-map-static-";
const version = prefix + "__VERSION__";
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(version)
      .then((cache) =>
        cache.addAll(
          [...assets].map(
            (url) => new Request(url, { cache: "reload", credentials: "omit" }),
          ),
        ),
      ),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key.startsWith(prefix) && key !== version) await caches.delete(key);
      }
      await self.clients.claim();
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!assets.has(path)) return;
  event.respondWith(
    caches
      .match(path, { cacheName: version })
      .then((hit) => hit || fetch(request)),
  );
});
