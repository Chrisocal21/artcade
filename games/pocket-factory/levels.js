// Pocket Factory levels. Pure data: adding a level needs no code.
// Ticks run 4 per second. "every" and "time" are in ticks (8 ticks = 2 seconds = 30 per minute).
// goal and star3 are items per minute delivered at the OUT tile.

export const ITEMS = {
  ore:   { name: 'Ore',   color: '#9aa3b5' },
  ingot: { name: 'Ingot', color: '#f2a93b' },
  gear:  { name: 'Gear',  color: '#b8c0cc' }
};

export const MACHINES = {
  smelter: { name: 'Smelter', input: 'ore', need: 1, output: 'ingot', time: 8 },
  press:   { name: 'Press', input: 'ingot', need: 2, output: 'gear', time: 8, sprite: 'assembler' }
};

export const chapters = [
  {
    id: 1,
    name: 'Chapter 1: First Line',
    levels: [
      {
        id: '1-1', name: 'First Belt',
        hint: 'Drag from IN to OUT to lay a belt. Then press Run.',
        w: 10, h: 6,
        sources: [{ x: 1, y: 2, item: 'ore', every: 8 }],
        delivery: { x: 8, y: 3, item: 'ore' },
        walls: [[4, 1], [4, 2], [4, 3]],
        tools: ['belt', 'erase'],
        goal: 20, star3: 28, par: 9
      },
      {
        id: '1-2', name: 'Smelt It',
        hint: 'Smelters take ore in the back and push ingots out the front. Tap a Smelter to turn it.',
        w: 10, h: 6,
        sources: [{ x: 1, y: 3, item: 'ore', every: 8 }],
        delivery: { x: 8, y: 1, item: 'ingot' },
        walls: [[5, 2], [5, 3], [5, 4], [5, 5]],
        tools: ['belt', 'smelter', 'erase'],
        goal: 20, star3: 28, par: 8
      },
      {
        id: '1-3', name: 'Double Up',
        hint: 'One Smelter makes 30 a minute. You need 40. Belts cannot join on their own: a Merger takes lines in its back and sides and sends them out the front.',
        w: 11, h: 7,
        sources: [{ x: 1, y: 1, item: 'ore', every: 8 }, { x: 1, y: 5, item: 'ore', every: 8 }],
        delivery: { x: 9, y: 3, item: 'ingot' },
        walls: [[5, 0], [5, 6]],
        tools: ['belt', 'smelter', 'merger', 'erase'],
        goal: 40, star3: 55, par: 12
      },
      {
        id: '1-4', name: 'Split Shift',
        hint: 'Ore comes twice as fast now. A Splitter takes items in the back and deals them out to every side that has something connected.',
        w: 10, h: 7,
        sources: [{ x: 1, y: 3, item: 'ore', every: 4 }],
        delivery: { x: 8, y: 3, item: 'ingot' },
        walls: [[4, 3], [5, 3]],
        tools: ['belt', 'splitter', 'merger', 'smelter', 'erase'],
        goal: 44, star3: 56, par: 17
      },
      {
        id: '1-5', name: 'Gear Up',
        hint: 'A Press squeezes 2 ingots into 1 gear. Feed it from two Smelters.',
        w: 11, h: 7,
        sources: [{ x: 1, y: 3, item: 'ore', every: 4 }],
        delivery: { x: 9, y: 3, item: 'gear' },
        walls: [[5, 0], [5, 6], [7, 1], [7, 5]],
        tools: ['belt', 'splitter', 'merger', 'smelter', 'press', 'erase'],
        goal: 20, star3: 28, par: 16
      },
      {
        id: '1-6', name: 'Three Way',
        hint: 'A Splitter can feed three ways at once: its front and both sides.',
        w: 12, h: 7,
        sources: [{ x: 1, y: 3, item: 'ore', every: 3 }],
        delivery: { x: 10, y: 3, item: 'ingot' },
        walls: [[7, 1], [7, 2], [7, 4], [7, 5]],
        tools: ['belt', 'splitter', 'merger', 'smelter', 'erase'],
        goal: 60, star3: 76, par: 20
      },
      {
        id: '1-7', name: 'Detour',
        hint: 'The wall only has a gap at the bottom. Find the way round.',
        w: 11, h: 8,
        sources: [{ x: 1, y: 6, item: 'ore', every: 4 }],
        delivery: { x: 9, y: 1, item: 'ingot' },
        walls: [[5, 0], [5, 1], [5, 2], [5, 3], [5, 4], [5, 5]],
        tools: ['belt', 'splitter', 'merger', 'smelter', 'erase'],
        goal: 44, star3: 56, par: 18
      },
      {
        id: '1-8', name: 'Gear Works',
        hint: 'Two ore lines, four Smelters, two Presses. Build the whole factory.',
        w: 13, h: 9,
        sources: [{ x: 1, y: 2, item: 'ore', every: 4 }, { x: 1, y: 6, item: 'ore', every: 4 }],
        delivery: { x: 12, y: 4, item: 'gear' },
        walls: [[9, 1], [9, 2], [9, 6], [9, 7]],
        tools: ['belt', 'splitter', 'merger', 'smelter', 'press', 'erase'],
        goal: 44, star3: 56, par: 29
      }
    ]
  }
];

export const allLevels = chapters.flatMap((c) => c.levels);
