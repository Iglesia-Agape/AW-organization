// Primero intenta la red (para ver siempre lo último) y, sin internet, usa la copia guardada.
var CACHE = 'aw-3';
var ARCHIVOS = ['./', 'index.html', 'canciones.html', 'config.js', 'datos.js', 'agenda.js', 'secuencias.js', 'timers.js', 'contenido.js', 'canciones.js', 'app.js',
  'logo.webp', 'anton-latin-400-normal.woff2', 'inter-latin-500-normal.woff2', 'inter-latin-700-normal.woff2', 'manifest.webmanifest', 'icon-192.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(ARCHIVOS.map(function (a) { return c.add(a).catch(function () {}); }));
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (k) {
    return Promise.all(k.filter(function (n) { return n !== CACHE; }).map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var p = e.request, u = new URL(p.url);
  var propio = u.origin === location.origin;
  // Canciones y listados públicos también se guardan. Nunca las peticiones con sesión del panel.
  var datos = /\/rest\/v1\/(canciones|agenda|contenido|links)$/.test(u.pathname) && !p.headers.has('authorization');
  if (p.method !== 'GET' || !(propio || datos)) return;
  e.respondWith(fetch(p).then(function (r) {
    if (r.ok) { var copia = r.clone(); e.waitUntil(caches.open(CACHE).then(function (c) { return c.put(p, copia); })); }
    return r;
  }).catch(function () {
    return caches.match(p, { ignoreSearch: propio }).then(function (r) {
      return r || (p.mode === 'navigate' ? caches.match('index.html') : Response.error());
    });
  }));
});
