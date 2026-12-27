// Keeps the app opening without a connection: pages come from the network first, built files from the cache first.
const CACHE = "nutrimind-v1";

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(["/", "/manifest.webmanifest", "/icon-192.png"]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

async function store(request, response) {
  if (response.ok) await (await caches.open(CACHE)).put(request, response.clone());
  return response;
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    // Only addresses without a query are kept: sign-in links carry one-time codes.
    event.respondWith(
      fetch(request)
        .then((response) => (url.search ? response : store(request, response)))
        .catch(async () => (await caches.match(url.pathname)) ?? (await caches.match("/")) ?? Response.error()),
    );
    return;
  }

  // File names under /assets/ change with their content.
  if (url.pathname.startsWith("/assets/")) {
    event.respondWith(
      caches.match(request).then((hit) => hit ?? fetch(request).then((response) => store(request, response))),
    );
  }
});
