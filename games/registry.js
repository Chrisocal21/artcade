// Every game in the arcade. To add a game: make its folder,
// add one entry here, and add its files to sw.js.
export const categories = ['All', 'Puzzle', 'Builder', 'Tycoon', 'Quick play', 'Create'];

export const games = [
  { id: 'pocket-factory', name: 'Pocket Factory', tags: ['Puzzle', 'Builder'], icon: 'factory', color: '#f2a93b', banner: 'games/pocket-factory/art/banner.jpg', path: '../games/pocket-factory/game.js' },
  { id: 'transit', name: 'Transit', tags: ['Puzzle'], icon: 'route', color: '#7c9cf0', banner: 'art/transit.svg', comingSoon: true },
  { id: 'farm', name: 'Farm Loop', tags: ['Tycoon', 'Builder'], icon: 'sprout', color: '#9ccf6a', banner: 'art/farm.svg', comingSoon: true },
  { id: 'dispatch', name: 'Dispatch', tags: ['Tycoon', 'Puzzle'], icon: 'truck', color: '#e07a5f', banner: 'art/dispatch.svg', comingSoon: true },
  { id: 'minesweeper', name: 'Minesweeper', tags: ['Quick play', 'Puzzle'], icon: 'mine', color: '#5fb3a1', banner: 'art/minesweeper.svg', comingSoon: true },
  { id: 'sketchpad', name: 'Sketchpad', tags: ['Create'], icon: 'pen', color: '#e0b04f', banner: 'art/sketchpad.svg', comingSoon: true },
  { id: 'solitaire', name: 'Solitaire', tags: ['Quick play'], icon: 'cards', color: '#c49be8', banner: 'art/solitaire.svg', comingSoon: true }
];
