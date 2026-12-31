// The production build supplies files and revision. Never cache arbitrary requests.
const prefix = "fuse-luminous-";
const current = prefix + revision;
// Cloudflare redirects /index.html to /. A redirected response cannot be
// replayed for a navigation, so cache the final URL directly.
const cachePath = (path) => (path === "/index.html" ? "/" : path);
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      // Cache.addAll commits as one batch. Integrity also catches a server returning
      // index.html in place of a missing asset during an upgrade.
      await cache.addAll(
        Object.entries(files).map(
          ([path, integrity]) =>
            new Request(cachePath(path), {
              integrity,
              cache: "reload",
              redirect: "error",
            }),
        ),
      );
      // Let the browser activate this build after the old tabs close.
      // An active player may still need files from the previous package.
    })(),
  );
});
self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      await self.clients.claim();
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((k) => k.startsWith(prefix) && k !== current)
          .map((k) => caches.delete(k)),
      );
    })(),
  );
});
self.addEventListener("fetch", (event) => {
  const request = event.request;
  const url = new URL(request.url);
  if (
    request.method !== "GET" ||
    url.origin !== self.location.origin ||
    request.headers.has("range")
  )
    return;
  const path = url.pathname === "/" ? "/index.html" : url.pathname;
  if (!Object.hasOwn(files, path)) return;
  event.respondWith(
    (async () => {
      const saved = await caches
        .match(cachePath(path), { cacheName: current })
        .catch(() => undefined);
      // Serve HTML and its hashed assets from the same complete package.
      return saved ?? fetch(request);
    })(),
  );
});
