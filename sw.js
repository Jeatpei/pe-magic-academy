const CACHE_NAME = 'pe-magic-academy-v5';
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './vendor/three.module.min.js',
  './css/style.css',
  './js/config.js',
  './js/curriculum.js',
  './js/audio.js',
  './js/storage.js',
  './js/sync.js',
  './js/scene3d.js',
  './js/app.js',
  './assets/icon.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const cl = res.clone();
          caches.open(CACHE_NAME).then((c) => c.put(e.request, cl));
        }
        return res;
      })
      .catch(() => caches.match(e.request).then((c) => c || caches.match('./index.html')))
  );
});
