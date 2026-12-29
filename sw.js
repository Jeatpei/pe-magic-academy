const CACHE_NAME = 'pe-magic-academy-v7';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/style.css',
  './js/config.js',
  './js/curriculum.js',
  './js/audio.js',
  './js/storage.js',
  './js/sync.js',
  './js/scene3d.js',
  './js/app.js',
  './assets/icon.jpg',
  './vendor/three.module.min.js',
  './vendor/qrcode.js'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Never cache cross-origin API requests or teacher console pages/assets
  if (url.origin !== self.location.origin || url.pathname.endsWith('/teacher.html') || url.pathname.endsWith('/teacher.js') || url.pathname.endsWith('/teacher.css')) {
    return;
  }
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
      if (res && res.status === 200 && res.type === 'basic') {
        const clone = res.clone();
        caches.open(CACHE_NAME).then((c) => c.put(e.request, clone));
      }
      return res;
    }).catch(() => cached))
  );
});
