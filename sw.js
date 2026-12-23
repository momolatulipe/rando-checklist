// Service worker : met toute l'app en cache pour qu'elle marche sans réseau.
// Chaque version publiée a son propre cache, rempli en entier avant de servir : l'app ne
// mélange jamais des fichiers de deux versions, même si le réseau coupe pendant une mise à jour.
// Une nouvelle version se télécharge à l'ouverture et sert à partir de l'ouverture suivante.
// VERSION est l'empreinte des fichiers de l'app : après une modification,
// lancer « node scripts/check.mjs --fix ». Le même script vérifie la liste ASSETS.
const PREFIX = 'rando-checklist-';
const VERSION = '877e46d35127';
const CACHE = PREFIX + VERSION;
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
  // Pas de skipWaiting : une page ouverte garde sa version jusqu'à sa fermeture.
  event.waitUntil(caches.open(CACHE)
    .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' })))));
});

self.addEventListener('activate', (event) => {
  // Seulement les anciennes copies de cette app : d'autres apps peuvent partager l'adresse.
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    try {
      return await fetch(req);
    } catch (e) {
      const home = req.mode === 'navigate' && await cache.match('./');
      if (home) return home;
      throw e;
    }
  })());
});
