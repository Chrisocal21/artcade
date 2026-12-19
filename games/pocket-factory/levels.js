// Pocket Factory levels. Pure data: adding a level needs no code.
// Ticks run 4 per second. "every" and "time" are in ticks (8 ticks = 2 seconds = 30 per minute).
// order: what the hub wants. rate = per minute to hold, total = how many to ship since Run. All lines at once.
// bonus: the level's third star (time, rate, none, max, all). Stars: fill the order, stay at par, beat the bonus.
// deposits: ore in the ground. The player builds a Miner on one; "every" is how often it digs (8 normal, 4 rich, 3 very rich).
// par counts every piece the player places, Miners included.

export const ITEMS = {
  ore:   { name: 'Iron ore',   color: '#9aa3b5' },
  ingot: { name: 'Ingot', color: '#f2a93b' },
  gear:  { name: 'Gear',  color: '#b8c0cc' },
  coal:  { name: 'Coal',  color: '#2e2f33' },
  steel: { name: 'Steel', color: '#8fa3b8' },
  copper: { name: 'Copper ore', color: '#c8743a' },
  copperingot: { name: 'Copper ingot', color: '#d9823f' },
  wire:  { name: 'Wire',  color: '#e0a050' }
};

export const MACHINES = {
  // the Smelter takes iron or copper ore and picks its recipe from whatever arrives first
  smelter: { name: 'Smelter', input: 'ore', need: 1, output: 'ingot', time: 8, recipes: { ore: 'ingot', copper: 'copperingot' } },
  press:   { name: 'Press', input: 'ingot', need: 2, output: 'gear', time: 8, sprite: 'assembler' },
  // two ingredients: takes lines in the back and both sides, so ore and coal can arrive separately
  foundry: { name: 'Foundry', in: { ore: 1, coal: 1 }, output: 'steel', time: 10, sides: true },
  wiremill: { name: 'Wire mill', input: 'copperingot', need: 1, output: 'wire', make: 2, time: 8 }
};

export const chapters = [
  {
    id: 1,
    name: 'Chapter 1: First Line',
    levels: [
      {
        id: '1-1', name: 'First Belt',
        hint: 'Tap the ore deposit to build a Miner, then drag a belt from it to the drop-off. Press Run.',
        w: 10, h: 6,
        deposits: [{ x: 1, y: 2, item: 'ore', every: 8 }],
        delivery: { x: 8, y: 3, item: 'ore' },
        walls: [[4, 1], [4, 2], [4, 3]],
        tools: ['miner', 'belt', 'erase'],
        order: [{ item: 'ore', rate: 20, total: 30 }],
        bonus: { type: 'time', sec: 75 },
        par: 10
      },
      {
        id: '1-2', name: 'Smelt It',
        hint: 'Smelters take ore in the back and push ingots out the front. Tap a Smelter to turn it.',
        w: 10, h: 6,
        deposits: [{ x: 1, y: 3, item: 'ore', every: 8 }],
        delivery: { x: 8, y: 1, item: 'ingot' },
        walls: [[5, 2], [5, 3], [5, 4], [5, 5]],
        tools: ['miner', 'belt', 'smelter', 'erase'],
        order: [{ item: 'ingot', rate: 20, total: 40 }],
        bonus: { type: 'rate', item: 'ingot', rate: 28 },
        par: 9
      },
      {
        id: '1-3', name: 'Double Up',
        hint: 'One Smelter makes 30 a minute. You need 40. Belts cannot join on their own: a Merger takes lines in its back and sides and sends them out the front.',
        w: 11, h: 7,
        deposits: [{ x: 1, y: 1, item: 'ore', every: 8 }, { x: 1, y: 5, item: 'ore', every: 8 }],
        delivery: { x: 9, y: 3, item: 'ingot' },
        walls: [[5, 0], [5, 6]],
        tools: ['miner', 'belt', 'smelter', 'merger', 'erase'],
        order: [{ item: 'ingot', rate: 40, total: 60 }],
        bonus: { type: 'none', piece: 'merger', note: 'the hub takes belts from any side' },
        par: 14
      },
      {
        id: '1-4', name: 'Split Shift',
        hint: 'Two pips means a rich deposit: twice the ore. A Splitter takes items in the back and deals them out to every side that has something connected.',
        w: 10, h: 7,
        deposits: [{ x: 1, y: 3, item: 'ore', every: 4 }],
        delivery: { x: 8, y: 3, item: 'ingot' },
        walls: [[4, 3], [5, 3]],
        tools: ['miner', 'belt', 'splitter', 'merger', 'smelter', 'erase'],
        order: [{ item: 'ingot', rate: 44, total: 100 }],
        bonus: { type: 'all', text: 'Only one Splitter and no Merger', parts: [{ type: 'max', piece: 'splitter', n: 1 }, { type: 'none', piece: 'merger' }] },
        par: 18
      },
      {
        id: '1-5', name: 'Gear Up',
        hint: 'A Press squeezes 2 ingots into 1 gear. Feed it from two Smelters.',
        w: 11, h: 7,
        deposits: [{ x: 1, y: 3, item: 'ore', every: 4 }],
        delivery: { x: 9, y: 3, item: 'gear' },
        walls: [[5, 0], [5, 6], [7, 1], [7, 5]],
        tools: ['miner', 'belt', 'splitter', 'merger', 'smelter', 'press', 'erase'],
        order: [{ item: 'gear', rate: 20, total: 30 }],
        bonus: { type: 'rate', item: 'gear', rate: 28 },
        par: 17
      },
      {
        id: '1-6', name: 'Three Way',
        hint: 'A Splitter can feed three ways at once: its front and both sides.',
        w: 12, h: 7,
        deposits: [{ x: 1, y: 3, item: 'ore', every: 3 }],
        delivery: { x: 10, y: 3, item: 'ingot' },
        walls: [[7, 1], [7, 2], [7, 4], [7, 5]],
        tools: ['miner', 'belt', 'splitter', 'merger', 'smelter', 'erase'],
        order: [{ item: 'ingot', rate: 60, total: 150 }],
        bonus: { type: 'time', sec: 150 },
        par: 21
      },
      {
        id: '1-7', name: 'Detour',
        hint: 'The wall only has a gap at the bottom. Find the way round.',
        w: 11, h: 8,
        deposits: [{ x: 1, y: 6, item: 'ore', every: 4 }],
        delivery: { x: 9, y: 1, item: 'ingot' },
        walls: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]],
        tools: ['miner', 'belt', 'splitter', 'merger', 'smelter', 'erase'],
        order: [{ item: 'ingot', rate: 44, total: 100 }],
        bonus: { type: 'rate', item: 'ingot', rate: 56 },
        par: 19
      },
      {
        id: '1-8', name: 'Gear Works',
        hint: 'Two ore lines, four Smelters, two Presses. Build the whole factory.',
        w: 13, h: 9,
        deposits: [{ x: 1, y: 2, item: 'ore', every: 4 }, { x: 1, y: 6, item: 'ore', every: 4 }],
        delivery: { x: 12, y: 4, item: 'gear' },
        walls: [[9, 1], [9, 2], [9, 6], [9, 7]],
        tools: ['miner', 'belt', 'splitter', 'merger', 'smelter', 'press', 'erase'],
        order: [{ item: 'gear', rate: 44, total: 100 }],
        bonus: { type: 'time', sec: 150 },
        par: 31
      }
    ]
  }
];

export const allLevels = chapters.flatMap((c) => c.levels);
