// Open Factory: a generated world you build at your own pace.
// Pure data and functions. The engine in game.js plays it like a level with level.open = true.

export const SIZES = {
  small:  { label: 'Small',  w: 26, h: 16 },
  medium: { label: 'Medium', w: 36, h: 22 },
  large:  { label: 'Large',  w: 48, h: 30 }
};
export const RICHNESS = {
  poor:   { label: 'Poor',   weights: [[8, 0.75], [4, 0.22], [3, 0.03]] },
  normal: { label: 'Normal', weights: [[8, 0.5], [4, 0.38], [3, 0.12]] },
  rich:   { label: 'Rich',   weights: [[8, 0.25], [4, 0.45], [3, 0.3]] }
};
export const DEPOSITS = {
  few:    { label: 'Few',    per: 110 },
  normal: { label: 'Normal', per: 70 },
  many:   { label: 'Many',   per: 45 }
};
export const PACE = {
  relaxed:   { label: 'Relaxed',   mult: 0.5 },
  normal:    { label: 'Normal',    mult: 1 },
  demanding: { label: 'Demanding', mult: 2 }
};
export const DEFAULTS = { size: 'medium', richness: 'normal', deposits: 'normal', pace: 'normal' };

// Milestones, like Space Elevator phases: ship these, unlock those
export const PHASES = [
  { name: 'Get digging',  ship: { ore: 40 },    unlock: ['smelter'],            note: 'Mine iron ore and belt it to the hub.' },
  { name: 'First metal',  ship: { ingot: 100 }, unlock: ['splitter', 'merger'], note: 'Smelt ore into ingots.' },
  { name: 'Scale up',     ship: { ingot: 300 }, unlock: ['press'],              note: 'More Miners, more Smelters. Split and merge lines.' },
  { name: 'Gear works',   ship: { gear: 120 },  unlock: [],                     note: 'Press ingots into gears.' }
];
export const START_TOOLS = ['miner', 'belt', 'erase'];

export function phaseNeeds(i, pace) {
  const p = PHASES[i];
  if (!p) return {};
  const mult = PACE[pace]?.mult || 1;
  return Object.fromEntries(Object.entries(p.ship).map(([k, v]) => [k, Math.max(5, Math.round((v * mult) / 5) * 5)]));
}

export function toolsFor(phase) {
  const t = [...START_TOOLS];
  for (let i = 0; i < phase && i < PHASES.length; i++) t.splice(t.length - 1, 0, ...PHASES[i].unlock);
  return t;
}

// Small seeded random generator so a seed always makes the same world
function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const newSeed = () => Math.floor(Math.random() * 900000) + 100000;

export function generateWorld(settings, seed) {
  const s = { ...DEFAULTS, ...settings };
  const { w, h } = SIZES[s.size];
  const r = rng(seed);
  const hub = { x: Math.floor(w / 2), y: Math.floor(h / 2) };
  const taken = new Set([`${hub.x},${hub.y}`]);
  const near = (x, y, d) => Math.abs(x - hub.x) <= d && Math.abs(y - hub.y) <= d;
  const pick = (weights) => { let v = r(); for (const [e, p] of weights) { if ((v -= p) <= 0) return e; } return weights[0][0]; };

  // Ore deposits: spread out, kept off the hub and the map edge
  const deposits = [];
  const target = Math.max(4, Math.round((w * h) / DEPOSITS[s.deposits].per));
  let tries = 0;
  while (deposits.length < target && tries++ < 4000) {
    const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
    if (near(x, y, 3)) continue;
    if (deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 3)) continue;
    deposits.push({ x, y, item: 'ore', every: pick(RICHNESS[s.richness].weights) });
    taken.add(`${x},${y}`);
  }
  // Always give a normal deposit close to the hub so the first minute is not a long walk
  if (!deposits.some((d) => Math.abs(d.x - hub.x) + Math.abs(d.y - hub.y) <= 7)) {
    const d = { x: hub.x - 5, y: hub.y - 2, item: 'ore', every: 8 };
    deposits.push(d); taken.add(`${d.x},${d.y}`);
  }

  // Rock clusters to route around
  const walls = [];
  const clusters = Math.round((w * h) / 90);
  for (let c = 0; c < clusters; c++) {
    let x = Math.floor(r() * w), y = Math.floor(r() * h);
    const len = 2 + Math.floor(r() * 5);
    for (let i = 0; i < len; i++) {
      const k = `${x},${y}`;
      const besideDeposit = deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) <= 1);
      if (x >= 0 && y >= 0 && x < w && y < h && !taken.has(k) && !near(x, y, 2) && !besideDeposit) { walls.push([x, y]); taken.add(k); }
      if (r() < 0.5) x += r() < 0.5 ? 1 : -1; else y += r() < 0.5 ? 1 : -1;
    }
  }

  return {
    id: 'open', open: true, name: 'Open Factory',
    hint: 'Build at your own pace. Your factory never stops: ship what the hub asks for to reach the next milestone.',
    w, h, deposits, walls,
    delivery: { x: hub.x, y: hub.y, item: null },
    par: Infinity
  };
}
