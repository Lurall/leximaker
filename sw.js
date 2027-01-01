// Offline-First Service Worker for LEXIMAKER Minecraft Edition (GitHub Pages PWA)
const CACHE_NAME = 'leximaker-mc-v11-shell';
const SHELL_ASSETS = [
  './',
  './index.html',
  './css/style.css',
  './fonts/Minecraft.ttf',
  './js/advancements.js',
  './js/app.js',
  './js/arena-fx.js',
  './js/audio.js',
  './js/book-engine.js',
  './js/games.js',
  './js/grammar.js',
  './js/mc-sprites.js',
  './js/shaders.js',
  './js/srs.js',
  './data/de.js',
  './data/de-extra.js',
  './data/en.js',
  './data/en-extra.js',
  './data/ru.js',
  './data/ru-extra.js',
  './manifest.json',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(SHELL_ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || e.request.headers.has('range')) return;
  // Let external avatar APIs pass through cleanly without bloating SW cache
  if (!e.request.url.startsWith(self.location.origin)) return;
  e.respondWith(
    caches.match(e.request).then((cached) => {
      if (cached) return cached;
      return fetch(e.request).then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
        }
        return res;
      });
    })
  );
});
