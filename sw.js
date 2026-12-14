// Offline cache. Bump VERSION whenever any file changes.
// Every file the arcade uses must be listed in FILES.
const VERSION = 'arcade-v5-home';
const FILES = [
  './',
  'index.html',
  'manifest.webmanifest',
  'css/arcade.css',
  'js/main.js',
  'js/save.js',
  'js/settings.js',
  'js/icons.js',
  'games/registry.js',
  'games/pocket-factory/game.js',
  'games/pocket-factory/levels.js',
  'games/pocket-factory/style.css',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'art/pocket-factory.svg',
  'art/transit.svg',
  'art/farm.svg',
  'art/dispatch.svg',
  'art/minesweeper.svg',
  'art/solitaire.svg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request))
  );
});
