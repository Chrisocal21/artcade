// Every game in the arcade. To add a game: make its folder,
// add one entry here, and add its files to sw.js.
export const categories = ['All', 'Puzzle', 'Builder', 'Tycoon', 'Quick play', 'Story', 'Create'];

export const games = [
  { id: 'pocket-factory', name: 'Pocket Factory', tags: ['Puzzle', 'Builder'], icon: 'factory', color: '#f2a93b', banner: 'games/pocket-factory/art/banner.jpg', path: '../games/pocket-factory/game.js' },
  // Guest games: free open-source games, cleaned of ads and trackers. License kept in each folder.
  { id: 'puzzles', name: 'Puzzle Collection', tags: ['Puzzle'], icon: 'grid', color: '#7c9cf0', banner: 'art/guest-puzzles.svg', path: '../games/guest-frame.js', guest: 'guest/puzzles/index.html', credit: 'Simon Tatham, HTML5 port by Mike Edmunds (MIT)' },
  { id: '2048', name: '2048', tags: ['Puzzle', 'Quick play'], icon: 'grid', color: '#edc22e', banner: 'art/guest-2048.svg', path: '../games/guest-frame.js', guest: 'guest/2048/index.html', credit: 'Gabriele Cirulli (MIT)' },
  { id: 'hextris', name: 'Hextris', tags: ['Quick play'], icon: 'hex', color: '#e74c3c', banner: 'art/guest-hextris.svg', path: '../games/guest-frame.js', guest: 'guest/hextris/index.html', credit: 'Hextris team (GPL-3.0)' },
  { id: 'adarkroom', name: 'A Dark Room', tags: ['Story'], icon: 'fire', color: '#c9b79c', banner: 'art/guest-adarkroom.svg', path: '../games/guest-frame.js', guest: 'guest/adarkroom/index.html', credit: 'Doublespeak Games (MPL-2.0)' },
  { id: 'transit', name: 'Transit', tags: ['Puzzle'], icon: 'route', color: '#7c9cf0', banner: 'art/transit.svg', comingSoon: true },
  { id: 'farm', name: 'Farm Loop', tags: ['Tycoon', 'Builder'], icon: 'sprout', color: '#9ccf6a', banner: 'art/farm.svg', comingSoon: true },
  { id: 'dispatch', name: 'Dispatch', tags: ['Tycoon', 'Puzzle'], icon: 'truck', color: '#e07a5f', banner: 'art/dispatch.svg', comingSoon: true },
  { id: 'minesweeper', name: 'Minesweeper', tags: ['Quick play', 'Puzzle'], icon: 'mine', color: '#5fb3a1', banner: 'art/minesweeper.svg', comingSoon: true },
  { id: 'sketchpad', name: 'Sketchpad', tags: ['Create'], icon: 'pen', color: '#e0b04f', banner: 'art/sketchpad.svg', comingSoon: true },
  { id: 'solitaire', name: 'Solitaire', tags: ['Quick play'], icon: 'cards', color: '#c49be8', banner: 'art/solitaire.svg', comingSoon: true }
];
