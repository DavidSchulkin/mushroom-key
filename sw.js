/* Offline cache for the app shell and keys. Bump VERSION on every release. */
const VERSION = 'mk-v7';
/* The photo lists name every bundled image, so all photos are cached for offline use. */
importScripts('glossary-photos.js', 'species-photos.js');
const SHELL = ['./', 'index.html', 'app.css', 'app.js', 'glossary.js', 'glossary-photos.js', 'species-photos.js',
  'keys/arora.json', 'keys/dc.json', 'manifest.webmanifest',
  'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png',
  ...Object.values(PHOTOS).map(p => p.src), ...Object.values(SPECIES_PHOTOS).map(p => p.src)];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
/* Cache first so the app opens instantly with no signal; refresh the cache in the background when online. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async c => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
