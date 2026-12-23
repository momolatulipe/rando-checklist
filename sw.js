// Service worker : met toute l'app en cache pour qu'elle marche sans réseau.
// Stratégie « réseau d'abord » : en ligne, on prend la dernière version publiée (et on
// rafraîchit le cache) ; hors ligne ou si le réseau traîne, on sert la copie en cache.
// La liste ASSETS est vérifiée par scripts/check.mjs : tout fichier de l'app doit y être.
const PREFIX = 'rando-checklist-';
const CACHE = `${PREFIX}v1`;
const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/app.css',
  './icons/apple-touch-icon.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon.svg',
  './js/app.js',
  './js/defaults.js',
  './js/store.js',
  './js/ui.js',
  './js/views/backup.js',
  './js/views/home.js',
  './js/views/list.js',
  './js/views/newtrip.js',
  './js/views/trip.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
    .then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  // Seulement les anciennes copies de cette app : d'autres apps peuvent partager l'adresse.
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// Au-delà de ce délai sans réponse du réseau (réseau faible), on sert la copie en cache.
const NETWORK_TIMEOUT_MS = 3000;

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const network = fetch(req).then(async (res) => {
    if (res.ok) await (await caches.open(CACHE)).put(req, res.clone());
    return res;
  });
  event.waitUntil(network.catch(() => {}));
  event.respondWith((async () => {
    try {
      const res = await Promise.race([network, new Promise((r) => setTimeout(r, NETWORK_TIMEOUT_MS, null))]);
      if (res) return res;
    } catch {
      // hors ligne : on passe au cache
    }
    const cache = await caches.open(CACHE);
    const hit = (await cache.match(req, { ignoreSearch: true })) || (req.mode === 'navigate' ? await cache.match('./') : null);
    return hit || network;
  })());
});
