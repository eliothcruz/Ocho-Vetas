'use strict';
// Hace que el juego instalado como app funcione sin internet.
// Siempre intenta primero la red (así llegan las actualizaciones) y guarda una copia;
// si no hay conexión, usa la copia guardada.
const COPIA = 'ochovetas-v6';
const ARCHIVOS = ['./', 'index.html', 'manifest.webmanifest', 'iconos/icono-192.png', 'iconos/icono-512.png',
  'js/util.js', 'js/data.js', 'js/sprites.js', 'js/items.js', 'js/world.js', 'js/entities.js', 'js/systems.js', 'js/jefes.js', 'js/audio.js', 'js/touch.js', 'js/ui.js', 'js/main.js'];

self.addEventListener('install', function (ev) {
  ev.waitUntil(caches.open(COPIA).then(function (c) { return c.addAll(ARCHIVOS); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (ev) {
  ev.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k !== COPIA; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (ev) {
  if (ev.request.method !== 'GET' || new URL(ev.request.url).origin !== location.origin) return;
  ev.respondWith(fetch(ev.request, { cache: 'no-cache' }).then(function (r) {
    if (r.ok) { const copia = r.clone(); caches.open(COPIA).then(function (c) { c.put(ev.request, copia); }); }
    return r;
  }).catch(function () { return caches.match(ev.request, { ignoreSearch: true }); }));
});
