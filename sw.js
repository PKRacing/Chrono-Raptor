/* Raptor Chrono — PK2026-V01.02 — fonctionnement hors ligne */
const APP_CACHE = 'raptor-chrono-PK2026-V01.02';
const TILE_CACHE = 'raptor-chrono-tuiles';
const MAX_TILES = 1500;
const APP_FILES = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(APP_CACHE).then(c => c.addAll(APP_FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(
    keys.filter(k => k.startsWith('raptor-chrono-PK') && k !== APP_CACHE).map(k => caches.delete(k))
  )).then(() => self.clients.claim()));
});

async function trimTiles() {
  const c = await caches.open(TILE_CACHE); const keys = await c.keys();
  for (let i = 0; i < keys.length - MAX_TILES; i++) await c.delete(keys[i]);
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  // Tuiles satellite : réseau d'abord, copie gardée pour le bord de piste sans réseau
  if (url.hostname === 'server.arcgisonline.com') {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone();
      caches.open(TILE_CACHE).then(c => c.put(req, copy)).then(trimTiles).catch(() => {});
      return res;
    }).catch(() => caches.match(req)));
    return;
  }
  // Application : réseau d'abord (pour recevoir les mises à jour), sinon copie locale
  if (url.origin === self.location.origin) {
    e.respondWith(fetch(req).then(res => {
      const copy = res.clone(); caches.open(APP_CACHE).then(c => c.put(req, copy)).catch(() => {});
      return res;
    }).catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  }
});
