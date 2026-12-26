// Service Worker - N&NW Checker V2.9.3 (Offline-First App Shell)
const CACHE_NAME = 'nnw-checker-v2.9.3';
const CORE_APP_SHELL_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './icon-192.png',
  './icon-512.png'
];
const OPTIONAL_APP_ASSETS = [
  './icon-512-maskable.png'
];

self.addEventListener('install', function(event) {
  event.waitUntil(
    caches.open(CACHE_NAME).then(function(cache) {
      return cache.addAll(CORE_APP_SHELL_ASSETS).then(function() {
        return Promise.all(
          OPTIONAL_APP_ASSETS.map(function(assetUrl) {
            return cache.add(assetUrl).catch(function() {
              return null;
            });
          })
        );
      });
    }).then(function() {
      return self.skipWaiting();
    })
  );
});

self.addEventListener('activate', function(event) {
  event.waitUntil(
    caches.keys().then(function(keys) {
      return Promise.all(
        keys.map(function(key) {
          if (key !== CACHE_NAME && key.indexOf('nnw-checker-') === 0) {
            return caches.delete(key);
          }
          return null;
        })
      );
    }).then(function() {
      return self.clients.claim();
    })
  );
});

self.addEventListener('fetch', function(event) {
  const req = event.request;
  if (!req || req.method !== 'GET') return;

  const url = new URL(req.url);
  // Jangan sekali-kali cache panggilan API rentas domain (cth. Google Apps Script)
  if (url.origin !== self.location.origin) return;

  // Strategi Network-First dengan sandaran Cache yang betul untuk fail aplikasi sendiri
  event.respondWith(
    fetch(req).then(function(networkResp) {
      if (networkResp && networkResp.ok && networkResp.type === 'basic') {
        const respClone = networkResp.clone();
        caches.open(CACHE_NAME).then(function(cache) {
          cache.put(req, respClone);
        }).catch(function() {});
      }
      return networkResp;
    }).catch(function() {
      return caches.match(req, { ignoreSearch: req.mode === 'navigate' }).then(function(cachedResp) {
        if (cachedResp) return cachedResp;
        if (req.mode === 'navigate') {
          return caches.match('./index.html').then(function(indexResp) {
            if (indexResp) return indexResp;
            return caches.match('./').then(function(rootResp) {
              if (rootResp) return rootResp;
              return new Response('Offline — fail aplikasi belum disimpan dalam cache.', {
                status: 503,
                statusText: 'Offline',
                headers: { 'Content-Type': 'text/plain; charset=utf-8' }
              });
            });
          });
        }
        return new Response('Offline', { status: 503, statusText: 'Offline' });
      });
    })
  );
});
