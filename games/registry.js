// Every game in the arcade. To add a game: make its folder,
// add one entry here, and add its files to sw.js.
export const categories = ['All', 'Puzzle', 'Builder', 'Tycoon', 'Quick play', 'Story', 'Create'];

export const games = [
  { id: 'pocket-factory', name: 'Pocket Factory', tags: ['Puzzle', 'Builder'], icon: 'factory', color: '#f2a93b', banner: 'games/pocket-factory/art/banner.jpg', path: '../games/pocket-factory/game.js' },
  { id: 'solitaire', name: 'Solitaire', tags: ['Quick play'], icon: 'cards', color: '#c49be8', banner: 'art/solitaire.svg', path: '../games/solitaire/game.js' },
  { id: 'mahjong', name: 'Mahjong', tags: ['Puzzle'], icon: 'grid', color: '#5fb3a1', banner: 'art/mahjong.svg', path: '../games/mahjong/game.js' },
  { id: 'sketchpad', name: 'Sketchpad', tags: ['Create'], icon: 'pen', color: '#e0b04f', banner: 'art/sketchpad.svg', path: '../games/sketchpad/game.js' },
  // Guest games: free open-source games, cleaned of ads and trackers. License kept in each folder.
  { id: 'puzzles', name: 'Puzzle Collection', tags: ['Puzzle'], icon: 'grid', color: '#7c9cf0', banner: 'art/banners/puzzles.jpg', path: '../games/guest-frame.js', guest: 'guest/puzzles/index.html', credit: 'Simon Tatham, HTML5 port by Mike Edmunds (MIT)' },
  { id: '2048', name: '2048', tags: ['Puzzle', 'Quick play'], icon: 'grid', color: '#edc22e', banner: 'art/banners/2048.jpg', path: '../games/guest-frame.js', guest: 'guest/2048/index.html', credit: 'Gabriele Cirulli (MIT)' },
  { id: 'hextris', name: 'Hextris', tags: ['Quick play'], icon: 'hex', color: '#e74c3c', banner: 'art/banners/hextris.jpg', path: '../games/guest-frame.js', guest: 'guest/hextris/index.html', credit: 'Hextris team (GPL-3.0)' },
  { id: 'adarkroom', name: 'A Dark Room', tags: ['Story'], icon: 'fire', color: '#c9b79c', banner: 'art/banners/adarkroom.jpg', path: '../games/guest-frame.js', guest: 'guest/adarkroom/index.html', credit: 'Doublespeak Games (MPL-2.0)' },
  { id: 'paint', name: 'Paint', tags: ['Create'], icon: 'pen', color: '#3b7dd8', banner: 'art/banners/paint.jpg', path: '../games/guest-frame.js', guest: 'guest/paint/index.html', credit: 'Isaiah Odhner, JS Paint (MIT)' },
  { id: 'minipaint', name: 'Mini Paint', tags: ['Create'], icon: 'pen', color: '#9b7bd4', banner: 'art/banners/minipaint.jpg', path: '../games/guest-frame.js', guest: 'guest/minipaint/index.html', credit: 'Vilius L., miniPaint (MIT)' },
  { id: 'evolve', name: 'Evolve', tags: ['Story','Tycoon'], icon: 'sprout', color: '#6fbf73', banner: 'art/banners/evolve.jpg', path: '../games/guest-frame.js', guest: 'guest/evolve/index.html', credit: 'Demagorddon, Evolve (MPL-2.0)' },
  { id: 'blockdrop', name: 'Block Drop', tags: ['Quick play'], icon: 'grid', color: '#e05fa0', banner: 'art/banners/blockdrop.jpg', path: '../games/guest-frame.js', guest: 'guest/blockdrop/index.html', credit: 'Aerolab, Blockrain (MIT)' },
  { id: 'gemswap', name: 'Gem Swap', tags: ['Quick play','Puzzle'], icon: 'grid', color: '#5fc3e0', banner: 'art/banners/gemswap.jpg', path: '../games/guest-frame.js', guest: 'guest/gemswap/index.html', credit: 'Rembound (MIT)' },
  { id: 'bubbles', name: 'Bubble Pop', tags: ['Quick play'], icon: 'hex', color: '#e0b04f', banner: 'art/banners/bubbles.jpg', path: '../games/guest-frame.js', guest: 'guest/bubbles/index.html', credit: 'Rembound (MIT)' },
  { id: 'breakout', name: 'Breakout', tags: ['Quick play'], icon: 'grid', color: '#f08a4b', banner: 'art/banners/breakout.jpg', path: '../games/guest-frame.js', guest: 'guest/breakout/index.html', credit: 'Jake Gordon (MIT)' },
  { id: 'flappy', name: 'Clumsy Bird', tags: ['Quick play'], icon: 'plane', color: '#4fb0e0', banner: 'art/banners/flappy.jpg', path: '../games/guest-frame.js', guest: 'guest/flappy/index.html', credit: 'Ellison Leao, Clumsy Bird (GPL-3.0)' },
  { id: 'chess', name: 'Chess', tags: ['Puzzle'], icon: 'gear', color: '#c9a46b', banner: 'art/banners/chess.jpg', path: '../games/guest-frame.js', guest: 'guest/chess/index.html', credit: 'Lauri Hartikka, simple-chess-ai (Apache-2.0)' },
  { id: 'transit', name: 'Transit', tags: ['Puzzle'], icon: 'route', color: '#7c9cf0', banner: 'art/transit.svg', comingSoon: true },
  { id: 'farm', name: 'Farm Loop', tags: ['Tycoon', 'Builder'], icon: 'sprout', color: '#9ccf6a', banner: 'art/farm.svg', comingSoon: true },
  { id: 'dispatch', name: 'Dispatch', tags: ['Tycoon', 'Puzzle'], icon: 'truck', color: '#e07a5f', banner: 'art/dispatch.svg', comingSoon: true },
];
