// The production build supplies files and revision. Never cache arbitrary requests.
const prefix = "fuse-luminous-";
const current = prefix + revision;
self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(current);
      // Cache.addAll commits as one batch. Integrity also catches a server returning
      // index.html in place of a missing asset during an upgrade.
      await cache.addAll(
        Object.entries(files).map(
          ([path, integrity]) =>
            new Request(path, { integrity, cache: "reload" }),
        ),
      );
      await self.skipWaiting();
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
        .match(path, { cacheName: current })
        .catch(() => undefined);
      // Prefer the latest HTML when online so a reload can pick up a new build.
      if (saved && request.mode === "navigate") {
        try {
          const response = await fetch(request, {
            signal: AbortSignal.timeout(1500),
          });
          if (response.ok) return response;
        } catch {}
      }
      return saved ?? fetch(request);
    })(),
  );
});
