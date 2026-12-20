/* Офлайн-кэш справочника. При обновлении файлов увеличьте номер версии. */
const CACHE = "rybolov-v4";
const ASSETS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./regions.json",
  "./favicon.svg",
  "./favicon.ico",
  "./apple-touch-icon.png",
  "./icon-192.png",
  "./icon-512.png",
  // картинки (в корне проекта)
  "./angle-left.png",
  "./angle-right.png",
  "./pike.png",
  "./zander.png",
  "./perch.png",
  "./bream.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache =>
        Promise.all(
          ASSETS.map(url =>
            cache.add(url).catch(err => console.warn("Не закэширован:", url, err))
          )
        )
      )
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key !== CACHE).map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // Для переходов по странице — сначала сеть, офлайн — сохранённый index.html.
  if (req.mode === "navigate") {
    event.respondWith(
      fetch(req)
        .then(res => {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put("./index.html", copy));
          return res;
        })
        .catch(() => caches.match("./index.html"))
    );
    return;
  }

  // Остальные локальные файлы — из кэша, при промахе — из сети с сохранением.
  event.respondWith(
    caches.match(req).then(cached => {
      if (cached) return cached;
      return fetch(req).then(res => {
        if (res && res.ok && res.type === "basic") {
          const copy = res.clone();
          caches.open(CACHE).then(cache => cache.put(req, copy));
        }
        return res;
      });
    })
  );
});