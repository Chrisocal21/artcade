// Your factory: one big generated world you build at your own pace, like Satisfactory seen from above.
// Pure data and functions. The engine in game.js plays it like a level with level.open = true.
// Building costs materials from hub storage; milestones are paid from storage and unlock machines.

export const WORLD_VERSION = 5;
export const SIZES = {
  small:  { label: 'Small',  w: 64,  h: 40 },
  medium: { label: 'Medium', w: 96,  h: 60 },
  large:  { label: 'Huge',   w: 128, h: 80 }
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

// Milestones, like the HUB in Satisfactory: pay these from storage, unlock those
export const PHASES = [
  { name: 'Get digging', ship: { ore: 40 },              unlock: ['smelter'],            note: 'Tap a deposit to build a Miner, then belt the ore to your HUB.' },
  { name: 'First metal', ship: { ingot: 60 },            unlock: ['splitter', 'merger'], note: 'Smelt ore into ingots. Ingots pay for everything you build, so keep them flowing.' },
  { name: 'Scale up',    ship: { ingot: 200 },           unlock: ['press'],              note: 'The best deposits are further out. Belt your way into the dark to find them.' },
  { name: 'Gear works',  ship: { gear: 60, ingot: 100 }, unlock: ['foundry'],            note: 'Press ingots into gears. Coal and steel come next.' },
  { name: 'Steel age',   ship: { steel: 60 },            unlock: ['wiremill'],            note: 'Coal sits in black deposits out in the dark. Feed ore into the back of a Foundry and coal into a side.' },
  { name: 'Wired up',    ship: { copperingot: 40, wire: 120 }, unlock: [],               note: 'Copper sits in orange deposits. Any Smelter turns copper ore into copper ingots, and a Wire mill turns each ingot into two wire.' },
  { name: 'Heavy industry', ship: { steel: 150, wire: 200, gear: 80 }, unlock: [],       note: 'Run more Foundries and Wire mills side by side. Steel and wire are the backbone of everything that comes next.' }
];
export const START_TOOLS = ['miner', 'belt', 'erase'];

// The build menu, like Satisfactory's: tabs, and when each piece unlocks (milestone index, -1 = from the start)
export const BUILD = [
  { tab: 'Special',    id: 'hub',      name: 'HUB',      unlock: -1, desc: 'Your base. Everything it receives goes into storage. Build it first.' },
  { tab: 'Production', id: 'miner',    name: 'Miner',    unlock: -1, desc: 'Sits on an ore deposit and digs. Faster on richer deposits.' },
  { tab: 'Production', id: 'smelter',  name: 'Smelter',  unlock: 0,  desc: 'Iron ore in the back, an ingot out the front.' },
  { tab: 'Production', id: 'press',    name: 'Press',    unlock: 2,  desc: 'Two ingots in, one gear out.' },
  { tab: 'Production', id: 'foundry',  name: 'Foundry',  unlock: 3,  desc: 'Iron ore and coal in, steel out. Takes lines in the back and both sides.' },
  { tab: 'Production', id: 'wiremill', name: 'Wire mill', unlock: 4, desc: 'One copper ingot in, two wire out.' },
  { tab: 'Logistics',  id: 'belt',     name: 'Belt',     unlock: -1, desc: 'Drag to lay a line. Tap a belt to turn it.' },
  { tab: 'Logistics',  id: 'splitter', name: 'Splitter', unlock: 1,  desc: 'One line in, shared out to the front and both sides.' },
  { tab: 'Logistics',  id: 'merger',   name: 'Merger',   unlock: 1,  desc: 'Joins up to three lines into one.' }
];
export const TABS = ['Production', 'Logistics', 'Special'];

// What each piece costs to build, paid from hub storage. Erasing refunds it in full.
export const COSTS = {
  hub: {}, belt: { ingot: 1 }, miner: { ingot: 8 }, smelter: { ingot: 10 },
  splitter: { ingot: 4 }, merger: { ingot: 4 }, press: { ingot: 15 }, foundry: { ingot: 20, gear: 10 }, wiremill: { steel: 10, ingot: 10 }
};
export const START_STORAGE = { ingot: 60 };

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

  // Ore deposits: spread out, kept off the hub and the map edge. The further out, the richer.
  const deposits = [];
  const target = Math.max(6, Math.round((w * h) / DEPOSITS[s.deposits].per));
  const far = Math.hypot(w / 2, h / 2);
  // two normal deposits close to the hub so the first minutes are not a long trek
  for (const [dx, dy] of [[-5, -2], [4, 4]]) {
    const d = { x: hub.x + dx, y: hub.y + dy, item: 'ore', every: 8 };
    deposits.push(d); taken.add(`${d.x},${d.y}`);
  }
  let tries = 0;
  while (deposits.length < target && tries++ < 8000) {
    const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
    if (near(x, y, 7)) continue;
    if (deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 4)) continue;
    let every = pick(RICHNESS[s.richness].weights);
    const out = Math.hypot(x - hub.x, y - hub.y) / far;          // 0 at the hub, 1 at the corners
    if (every > 3 && r() < out * 0.8) every = every === 8 ? 4 : 3;  // upgrade richness further out
    if (out < 0.25 && every === 3) every = 4;                       // no very rich deposits right next door
    deposits.push({ x, y, item: 'ore', every });
    taken.add(`${x},${y}`);
  }

  // No rocks any more: the ground is open, only ore and special items sit on it.
  // (Rock generation still runs so older worlds keep the same random sequence for anything placed after it.)
  const walls = [];
  const clusters = Math.round((w * h) / 70);
  for (let c = 0; c < clusters; c++) {
    let x = Math.floor(r() * w), y = Math.floor(r() * h);
    const len = 2 + Math.floor(r() * (r() < 0.2 ? 14 : 6));   // mostly small outcrops, some long ridges
    for (let i = 0; i < len; i++) {
      const k = `${x},${y}`;
      const besideDeposit = deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) <= 1);
      if (x >= 0 && y >= 0 && x < w && y < h && !taken.has(k) && !near(x, y, 3) && !besideDeposit) { /* rock removed */ }
      if (r() < 0.5) x += r() < 0.5 ? 1 : -1; else y += r() < 0.5 ? 1 : -1;
    }
  }

  // Supply drops: crashed crates of materials. Small ones near the landing, big ones far out.
  const drops = [];
  const dropTarget = Math.max(5, Math.round((w * h) / 380));
  tries = 0;
  while (drops.length < dropTarget && tries++ < 4000) {
    const x = 1 + Math.floor(r() * (w - 2)), y = 1 + Math.floor(r() * (h - 2));
    if (near(x, y, 6) || taken.has(`${x},${y}`)) continue;
    if (drops.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 8)) continue;
    const out = Math.hypot(x - hub.x, y - hub.y) / far;
    const ingot = Math.round((20 + out * 140 + r() * 30) / 5) * 5;
    const loot = { ingot };
    if (out > 0.45 && r() < 0.6) loot.gear = Math.round((5 + out * 30) / 5) * 5;
    drops.push({ x, y, loot });
    taken.add(`${x},${y}`);
  }

  // Coal deposits (added in world v4) use their own random stream, so older worlds keep every
  // deposit and drop they already had and simply gain coal out in the dark.
  const rc = rng((seed ^ 0x5c0a1) >>> 0);
  const coalTarget = Math.max(3, Math.round(target * 0.4));
  const coal = [];
  const freeAt = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && !taken.has(`${x},${y}`)
    && !deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 3)
    && !coal.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 4);
  // one a short trek past the lit area, so the Steel age never starts with a hunt across the map
  tries = 0;
  while (!coal.length && tries++ < 400) {
    const a = rc() * Math.PI * 2, dist = 12 + rc() * 3;
    const x = Math.round(hub.x + Math.cos(a) * dist), y = Math.round(hub.y + Math.sin(a) * dist);
    if (freeAt(x, y)) { coal.push({ x, y, item: 'coal', every: 8, late: true }); taken.add(`${x},${y}`); }
  }
  tries = 0;
  while (coal.length < coalTarget && tries++ < 6000) {
    const x = 1 + Math.floor(rc() * (w - 2)), y = 1 + Math.floor(rc() * (h - 2));
    if (near(x, y, 10) || !freeAt(x, y)) continue;
    const out = Math.hypot(x - hub.x, y - hub.y) / far;
    const every = out > 0.6 && rc() < 0.5 ? 3 : out > 0.3 && rc() < 0.6 ? 4 : 8;
    coal.push({ x, y, item: 'coal', every, late: true });
    taken.add(`${x},${y}`);
  }
  deposits.push(...coal);

  // Copper deposits (world v5), again on their own stream so coal and everything before stay put
  const rq = rng((seed ^ 0xc0ff3e) >>> 0);
  const copperTarget = Math.max(3, Math.round(target * 0.35));
  const copper = [];
  const freeCu = (x, y) => x > 0 && y > 0 && x < w - 1 && y < h - 1 && !taken.has(`${x},${y}`)
    && !deposits.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 3)
    && !copper.some((d) => Math.abs(d.x - x) + Math.abs(d.y - y) < 4);
  tries = 0;
  while (!copper.length && tries++ < 400) {
    const a = rq() * Math.PI * 2, dist = 11 + rq() * 3;
    const x = Math.round(hub.x + Math.cos(a) * dist), y = Math.round(hub.y + Math.sin(a) * dist);
    if (freeCu(x, y)) { copper.push({ x, y, item: 'copper', every: 8, late: true }); taken.add(`${x},${y}`); }
  }
  tries = 0;
  while (copper.length < copperTarget && tries++ < 6000) {
    const x = 1 + Math.floor(rq() * (w - 2)), y = 1 + Math.floor(rq() * (h - 2));
    if (near(x, y, 10) || !freeCu(x, y)) continue;
    const out = Math.hypot(x - hub.x, y - hub.y) / far;
    const every = out > 0.6 && rq() < 0.5 ? 3 : out > 0.3 && rq() < 0.6 ? 4 : 8;
    copper.push({ x, y, item: 'copper', every, late: true });
    taken.add(`${x},${y}`);
  }
  deposits.push(...copper);

  return {
    id: 'open', open: true, name: 'Your factory', drops, landing: { x: hub.x, y: hub.y },
    hint: 'Build at your own pace. Your factory never stops.',
    w, h, deposits, walls,
    delivery: { x: hub.x, y: hub.y, item: null },
    par: Infinity
  };
}
