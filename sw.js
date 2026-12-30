"use strict";

// Program ilk açılışta telefona kaydedilir, sonra internetsiz de açılır.
// Yeni sürüm arka planda indirilir ve bir sonraki açılışta görünür.
const CACHE = "topkumas-v1";
const FILES = ["./", "manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png"];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(FILES.map((f) => new Request(f, { cache: "reload" }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  // Aynı adresteki başka projelerin önbelleğine dokunma
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith("topkumas-") && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET" || !request.url.startsWith(self.registration.scope)) return;
  // Sayfa açılışları (index.html ya da ?... ekli adres) hep aynı kopyayı kullanır
  const key = request.mode === "navigate" ? self.registration.scope : request.url;
  const refresh = fetch(key, { cache: "no-cache" }).then(async (response) => {
    if (response.ok) await (await caches.open(CACHE)).put(key, response.clone());
    return response;
  });
  event.waitUntil(refresh.catch(() => {}));
  event.respondWith(
    caches.open(CACHE).then((cache) => cache.match(key)).then((cached) => cached || refresh)
  );
});
