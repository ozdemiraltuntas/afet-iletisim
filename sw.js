/* Afet İletişim — çevrimdışı önbellek. Sürüm değişince eski önbellek silinir. */
var CACHE = 'afet-0.4.2';
var FILES = ['./', 'index.html', 'style.css?v=0.4.2', 'app.js?v=0.4.2', 'manifest.json', 'icon-192.png', 'icon-512.png', 'logo-96.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var u = new URL(e.request.url);
  if (u.origin !== location.origin) return; // harita döşemeleri vb. önbelleğe alınmaz
  // Önce internet, yoksa önbellek (güncellemeler hemen gelsin, şebeke yoksa yine açılsın)
  e.respondWith(fetch(e.request, { cache: 'no-cache' }).then(function (r) {
    var c = r.clone(); caches.open(CACHE).then(function (ca) { ca.put(e.request, c); }); return r;
  }).catch(function () { return caches.match(e.request).then(function (r) { return r || caches.match('index.html'); }); }));
});
