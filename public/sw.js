/* Service Worker — güvenli, network-first.
   Eski sürüm /src dosyalarını önbelleğe alıp beyaz ekrana yol açıyordu.
   Artık yalnızca başarılı ağ yanıtlarını önbelleğe alır ve önce ağı dener. */
const CACHE_NAME = "hasyek-v2";

self.addEventListener("install", (e) => {
  self.skipWaiting();
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;

  // Önce ağ, başarısızsa önbellek
  e.respondWith(
    fetch(req)
      .then((res) => {
        const kopya = res.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(req, kopya)).catch(() => {});
        return res;
      })
      .catch(() => caches.match(req))
  );
});
