// Pocket Factory levels. Pure data: adding a level needs no code.
// Ticks run 4 per second. "every" and "time" are in ticks (8 ticks = 2 seconds = 30 per minute).
// goal and star3 are items per minute delivered at the OUT tile.

export const ITEMS = {
  ore:   { name: 'Ore',   color: '#9aa3b5' },
  ingot: { name: 'Ingot', color: '#f2a93b' }
};

export const MACHINES = {
  smelter: { name: 'Smelter', input: 'ore', need: 1, output: 'ingot', time: 8 }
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
        hint: 'One Smelter makes 30 a minute. You need 40.',
        w: 11, h: 7,
        sources: [{ x: 1, y: 1, item: 'ore', every: 8 }, { x: 1, y: 5, item: 'ore', every: 8 }],
        delivery: { x: 9, y: 3, item: 'ingot' },
        walls: [[5, 0], [5, 6]],
        tools: ['belt', 'smelter', 'erase'],
        goal: 40, star3: 55, par: 12
      }
    ]
  }
];

export const allLevels = chapters.flatMap((c) => c.levels);
