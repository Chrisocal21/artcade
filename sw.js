// Offline cache. Bump VERSION whenever any file changes.
// Every file the arcade uses must be listed in FILES.
// These cache names keep the app's first name, so devices don't lose their downloaded games.
const GUESTS = 'artcade-guests';   // downloaded guest games survive app updates
const VERSION = 'artcade-v61';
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
  'games/pocket-factory/open.js',
  'games/pocket-factory/style.css',
  'games/pocket-factory/art/belt.png',
  'games/pocket-factory/art/corner.png',
  'games/pocket-factory/art/tee.png',
  'games/pocket-factory/art/sidemerge.png',
  'games/pocket-factory/art/fullmerge.png',
  'games/pocket-factory/art/bridge.png',
  'games/pocket-factory/art/endcap.png',
  'games/pocket-factory/art/splitter3.png',
  'games/pocket-factory/art/smelter.png',
  'games/pocket-factory/art/splitter.png',
  'games/pocket-factory/art/merger.png',
  'games/pocket-factory/art/assembler.png',
  'games/pocket-factory/art/source.png',
  'games/pocket-factory/art/delivery.png',
  'games/pocket-factory/art/pillar.png',
  'games/pocket-factory/art/crates.png',
  'games/pocket-factory/art/ore.png',
  'games/pocket-factory/art/ingot.png',
  'games/pocket-factory/art/gear.png',
  'games/pocket-factory/art/mergerhub.png',
  'games/pocket-factory/art/splitterhub.png',
  'games/pocket-factory/art/miner.png',
  'games/pocket-factory/art/hub.png',
  'games/pocket-factory/art/supplydrop.png',
  'games/pocket-factory/art/coal.png',
  'games/pocket-factory/art/steel.png',
  'games/pocket-factory/art/foundry.png',
  'games/pocket-factory/art/copper.png',
  'games/pocket-factory/art/copperingot.png',
  'games/pocket-factory/art/wire.png',
  'games/pocket-factory/art/deposit-copper.png',
  'games/pocket-factory/art/wiremill.png',
  'games/pocket-factory/art/ui-frame.svg',
  'games/pocket-factory/art/ui-slot.svg',
  'games/pocket-factory/art/ui-sel.svg',
  'games/pocket-factory/art/ui-build.svg',
  'games/pocket-factory/art/ui-danger.svg',
  'games/pocket-factory/art/deposit-ore.png',
  'games/pocket-factory/art/deposit-coal.png',
  'games/pocket-factory/art/floor.jpg',
  'games/pocket-factory/art/banner.jpg',
  'icons/icon.svg',
  'icons/icon-192.png',
  'icons/icon-512.png',
  'art/pocket-factory.svg',
  'art/transit.svg',
  'art/farm.svg',
  'art/dispatch.svg',
  'art/minesweeper.svg',
  'art/solitaire.svg',
  'art/sketchpad.svg',
  'games/guest-frame.js',
  'games/solitaire/game.js',
  'games/solitaire/style.css',
  'games/mahjong/game.js',
  'games/mahjong/style.css',
  'games/sketchpad/game.js',
  'games/sketchpad/store.js',
  'games/sketchpad/style.css',
  'art/mahjong.svg',
  'art/banners/puzzles.jpg',
  'art/banners/2048.jpg',
  'art/banners/hextris.jpg',
  'art/banners/adarkroom.jpg',
  'art/banners/paint.jpg',
  'art/banners/minipaint.jpg',
  'art/banners/evolve.jpg',
  'art/banners/blockdrop.jpg',
  'art/banners/gemswap.jpg',
  'art/banners/bubbles.jpg',
  'art/banners/breakout.jpg',
  'art/banners/flappy.jpg',
  'art/banners/chess.jpg'
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FILES)).then(() => self.skipWaiting()));
});

// Guest pages fixed in v60: Evolve starts offline, puzzles no longer jump to an outside site.
const FIXED_IN_60 = /\/guest\/(evolve\/index|puzzles\/[^/]+)\.html$/;

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    // Coming from an older version: drop the old copies of those pages once, so the new ones load
    if (keys.some((k) => /^artcade-v\d+$/.test(k) && Number(k.slice(9)) < 60)) {
      const guests = await caches.open(GUESTS);
      const stale = (await guests.keys()).filter((r) => FIXED_IN_60.test(new URL(r.url).pathname));
      await Promise.all(stale.map((r) => guests.delete(r)));
    }
    await Promise.all(keys.filter((k) => k !== VERSION && k !== GUESTS).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // Download lists always come fresh, so a corrected list reaches devices that saw an old one
  if (url.pathname.endsWith('/files.json')) return;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request).then((res) => {
      // Anything from a guest game that loads while online is kept for offline play
      if (res.ok && url.origin === location.origin && url.pathname.includes('/guest/')) {
        const copy = res.clone();
        caches.open(GUESTS).then((c) => c.put(e.request, copy));
      }
      return res;
    }))
  );
});
