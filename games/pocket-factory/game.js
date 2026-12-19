// Pocket Factory: factory building as a puzzle.
// Follows the Artcade game contract: start(state) pause() resume() getState() getSummary() destroy()
import { chapters, allLevels, ITEMS, MACHINES } from './levels.js';
import { SIZES, RICHNESS, DEPOSITS, PACE, DEFAULTS, PHASES, COSTS, START_STORAGE, WORLD_VERSION, BUILD, TABS, phaseNeeds, toolsFor, generateWorld, newSeed } from './open.js';

const TICK_MS = 250;            // 4 ticks per second
const WINDOW = 60;              // rate window: 60 ticks = 15 seconds
const HOLD = 32;                // goal must hold 8 seconds to clear
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

const svg = (b, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const IC = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  belt: svg('<rect x="3" y="8" width="18" height="8" rx="3"/><path d="M8 10l2 2-2 2M13 10l2 2-2 2"/>'),
  smelter: svg('<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M9 6V3M15 6V3"/><path d="M8 14h8"/>'),
  splitter: svg('<path d="M3 12h7"/><path d="M10 12l4-5h6M10 12l4 5h6"/><path d="M17 4l3 3-3 3M17 14l3 3-3 3"/>'),
  miner: svg('<path d="M4 20h16"/><path d="M7 20V9h10v11"/><path d="M12 9V4M9 4h6"/><path d="M10 14l2 3 2-3"/>'),
  merger: svg('<path d="M3 6h5l4 6M3 18h5l4-6M3 12h9"/><path d="M12 12h9M17 9l3 3-3 3"/>'),
  press: svg('<circle cx="9" cy="10" r="4"/><circle cx="16" cy="15" r="3"/><path d="M9 3v2M9 15v2M2 10h2M14 10h2"/>'),
  erase: svg('<path d="M4 15l8-8 7 7-5 5H8z"/><path d="M14 20h6"/>'),
  run: svg('<path d="M7 5l12 7-12 7z"/>'),
  menu: svg('<path d="M4 7h16M4 12h16M4 17h16"/>'),
  hub: svg('<path d="M3 10l9-6 9 6v10H3z"/><path d="M9 20v-6h6v6"/>'),
  build: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><path d="M17.5 14v7M14 17.5h7"/>'),
  home: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>'),
  full: svg('<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>'),
  close: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  clear: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  undo: svg('<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 0 1 0 10h-3"/>'),
  fast: svg('<path d="M4 6l8 6-8 6z"/><path d="M12 6l8 6-8 6z"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 20),
  star: (on, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="${on ? '#f2a93b' : 'none'}" stroke="${on ? '#f2a93b' : '#5b6478'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`
};
const stars = (n, s) => [0, 1, 2].map((i) => IC.star(i < n, s)).join('');

export default function createGame({ root, buzz = () => {} }) {
  let save = { progress: {}, layouts: {}, current: null, playedMs: 0, open: null };
  let cam = null;            // Open Factory camera: { cell, x, y }
  const pointers = new Map(); // live touches, for pinch and pan
  let gesture = null, pendingTap = null;
  let wallSet = new Set(), depMap = new Map();
  let fog = null, fogCanvas = null, fogDirty = true;   // world: which tiles you have uncovered
  let meterHtml = '', storeHtml = '', storeAll = false;
  let buildTab = 'Production', dropMap = new Map(), toastTimer = null;
  let level = null;          // current level data
  let pieces = new Map();    // "x,y" -> { t, x, y, d, ... }
  let tool = 'belt';
  let sim = null;
  let running = false;       // sim running
  let active = true;         // not paused by the shell
  let raf = 0, lastT = 0, acc = 0;
  let drag = null;
  let els = {};
  let resultShown = false;
  let speed = 1;             // 1x, 2x, 4x simulation speed
  let history = [];          // previous layouts for Undo

  // Tile art (ChatGPT tile sheet, sliced). Simple shapes are drawn until images load.
  const SPRITES = ['belt', 'corner', 'tee', 'sidemerge', 'fullmerge', 'bridge', 'endcap', 'smelter', 'splitter', 'splitter3', 'merger', 'assembler', 'source', 'delivery', 'pillar', 'crates', 'ore', 'ingot', 'gear', 'mergerhub', 'splitterhub', 'miner', 'deposit-ore', 'deposit-coal', 'hub', 'supplydrop', 'coal', 'steel', 'foundry', 'copper', 'copperingot', 'wire', 'deposit-copper', 'wiremill'];
  const img = {};
  SPRITES.forEach((n) => { const i = new Image(); i.src = new URL(`./art/${n}.png`, import.meta.url).href; img[n] = i; });
  const floorImg = new Image();
  floorImg.src = new URL('./art/floor.jpg', import.meta.url).href;
  const ok = (n) => img[n] && img[n].complete && img[n].naturalWidth > 0;

  // Per-game stylesheet
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./style.css', import.meta.url).href;
  document.head.appendChild(link);

  const key = (x, y) => `${x},${y}`;
  const isWall = (x, y) => wallSet.has(key(x, y));
  const depositAt = (x, y) => depMap.get(key(x, y));
  const isDelivery = (x, y) => !!level.delivery && level.delivery.x === x && level.delivery.y === y;
  const inside = (x, y) => x >= 0 && y >= 0 && x < level.w && y < level.h;
  const dropAt = (x, y) => dropMap.get(key(x, y));   // an unopened supply drop's index
  const fixed = (x, y) => !inside(x, y) || isWall(x, y) || isDelivery(x, y) || dropAt(x, y) !== undefined;
  // ---------- World: storage, costs, fog ----------
  const world = () => level && level.open;
  const costOf = (t) => (world() ? COSTS[t] || {} : {});
  const have = (k) => save.open.storage[k] || 0;
  const affords = (c) => Object.entries(c).every(([k, v]) => have(k) >= v);
  function pay(c, sign = 1) { for (const [k, v] of Object.entries(c)) save.open.storage[k] = have(k) - sign * v; }
  const costText = (c) => Object.entries(c).map(([k, v]) => `${v} ${nm(k).toLowerCase()}`).join(', ');
  const isRevealed = (x, y) => !world() || (fog && fog[y * level.w + x] === 1);
  function reveal(x, y, r) {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const tx = x + i, ty = y + j;
      if (tx < 0 || ty < 0 || tx >= level.w || ty >= level.h || i * i + j * j > r * r + r) continue;
      if (!fog[ty * level.w + tx]) { fog[ty * level.w + tx] = 1; fogDirty = true; }
    }
  }
  function fogToStr() {
    let s = '';
    for (let i = 0; i < fog.length; i += 8) { let b = 0; for (let j = 0; j < 8; j++) if (fog[i + j]) b |= 1 << j; s += String.fromCharCode(b); }
    return btoa(s);
  }
  function fogFromStr(str) {
    const s = atob(str);
    for (let i = 0; i < s.length; i++) { const b = s.charCodeAt(i); for (let j = 0; j < 8; j++) if (b & (1 << j)) fog[i * 8 + j] = 1; }
  }
  // A small picture of the fog, one pixel per tile, scaled up smoothly so the edge of the known world is soft
  function rebuildFog() {
    if (!fogCanvas) fogCanvas = document.createElement('canvas');
    fogCanvas.width = level.w; fogCanvas.height = level.h;
    const fctx = fogCanvas.getContext('2d');
    const im = fctx.createImageData(level.w, level.h);
    for (let i = 0; i < fog.length; i++) { im.data[i * 4] = 14; im.data[i * 4 + 1] = 14; im.data[i * 4 + 2] = 18; im.data[i * 4 + 3] = fog[i] ? 0 : 250; }
    fctx.putImageData(im, 0, 0);
    fogDirty = false;
  }
  // Save the running world: pieces with what they carry, the fog, and where the camera was
  function snapshotWorld() {
    if (!world()) return;
    save.layouts.open = [...pieces.values()].map((p) => {
      const o = { t: p.t, x: p.x, y: p.y, d: p.d };
      if (p.item) o.item = { type: p.item.type };
      if (p.buf) o.buf = p.buf;
      if (p.prog) o.prog = p.prog;
      if (p.out) o.out = p.out;
      if (p.hold) o.hold = p.hold;
      if (p.rr) o.rr = p.rr;
      if (p.feed) o.feed = p.feed;
      if (p.making) o.making = p.making;
      if (p.outLeft) o.outLeft = p.outLeft;
      return o;
    });
    save.open.fog = fogToStr();
    if (cam) save.open.cam = { ...cam };
  }

  const unlockedB = (b) => save.open.phase > b.unlock;
  const hasHub = () => !!save.open?.hub;
  function hotbar() {
    if (!hasHub()) return ['hub'];
    return BUILD.filter((b) => b.id !== 'hub' && unlockedB(b)).map((b) => b.id);
  }
  const bname = (id) => BUILD.find((b) => b.id === id)?.name || (id === 'erase' ? 'Dismantle' : id);
  function collectDrop(i) {
    const d = level.drops[i];
    pay(d.loot, -1);
    save.open.collected.push(i);
    dropMap.delete(key(d.x, d.y));
    buzz(30);
    flash(`Supply drop opened: +${costText(d.loot)}`);
    updateStore(); draw();
  }

  const totalStars = () => Object.values(save.progress).reduce((n, p) => n + (p.stars || 0), 0);
  const unlocked = (i) => i === 0 || (save.progress[allLevels[i - 1].id]?.stars || 0) > 0;

  // ---------- Level select ----------
  function showLevels() {
    running = false;
    sim = null;
    level = null;
    save.current = null;
    root.innerHTML = `
      <div class="pf pf-select">
        <div class="pf-top">
          <div>
            <div class="eyebrow">Pocket Factory</div>
            <div class="pf-h1">Challenges</div>
          </div>
          <div class="pf-total">${IC.star(true, 20)}<span>${totalStars()} of ${allLevels.length * 3}</span></div>
        </div>
        <section class="pf-open-card">
          <div>
            <div class="eyebrow">Your factory</div>
            <div class="pf-open-title">${save.open ? 'Back to your world' : 'Start your world'}</div>
            <p class="muted">The main game: one big world, built at your own pace. These challenges are short puzzles on the side.</p>
            ${save.open ? `<p class="pf-open-status">Milestone ${Math.min(save.open.phase + 1, PHASES.length)} of ${PHASES.length}${save.open.phase >= PHASES.length ? ' · complete' : ': ' + PHASES[save.open.phase].name} · seed ${save.open.seed}</p>` : ''}
          </div>
          <div class="pf-open-btns">
            ${save.open ? `<button class="pf-btn primary" data-open="continue">Continue</button>` : ''}
            <button class="pf-btn ${save.open ? '' : 'primary'}" data-open="new">New world</button>
          </div>
        </section>
        ${chapters.map((c) => `
          <section class="pf-chapter">
            <h2>${c.name}</h2>
            <div class="pf-level-grid">
              ${c.levels.map((l) => {
                const i = allLevels.indexOf(l);
                const open = unlocked(i);
                const st = save.progress[l.id]?.stars || 0;
                return `<button class="pf-level ${open ? '' : 'locked'}" data-id="${l.id}" ${open ? '' : 'disabled'}>
                  <div class="pf-level-num">${l.id}</div>
                  <div class="pf-level-name">${l.name}</div>
                  <div class="pf-level-stars">${open ? stars(st, 20) : `${IC.lock}<span>Clear the one before</span>`}</div>
                </button>`;
              }).join('')}
            </div>
          </section>`).join('')}
      </div>`;
    root.querySelectorAll('.pf-level:not(.locked)').forEach((b) =>
      b.addEventListener('click', () => { buzz(); openLevel(b.dataset.id); }));
    root.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => {
      buzz();
      if (b.dataset.open === 'continue') openLevel('open'); else showOpenSetup();
    }));
  }

  // ---------- Open Factory setup ----------
  function showOpenSetup() {
    const pick = { ...DEFAULTS, ...(save.open?.settings || {}) };
    let seed = newSeed();
    const group = (name, label, table) => `
      <div class="pf-setting">
        <div class="pf-setting-label">${label}</div>
        <div class="pf-chips">${Object.entries(table).map(([k, v]) => `<button class="pf-chip ${pick[name] === k ? 'on' : ''}" data-set="${name}" data-val="${k}">${v.label}</button>`).join('')}</div>
      </div>`;
    root.innerHTML = `
      <div class="pf pf-select pf-setup">
        <div class="pf-top">
          <button class="pf-back" data-act="${save.open ? 'world' : 'levels'}">${IC.back}<span>${save.open ? 'Back' : 'Challenges'}</span></button>
          <div><div class="eyebrow">Pocket Factory</div><div class="pf-h1">New world</div></div>
        </div>
        ${group('size', 'Map size', SIZES)}
        ${group('richness', 'Ore richness', RICHNESS)}
        ${group('deposits', 'Ore deposits', DEPOSITS)}
        ${group('pace', 'Goal pace', PACE)}
        <div class="pf-setting">
          <div class="pf-setting-label">Map seed</div>
          <div class="pf-chips"><span class="pf-seed" id="pf-seed">${seed}</span><button class="pf-chip" data-act="reroll">New seed</button></div>
        </div>
        ${save.open ? '<p class="pf-warn">A new world replaces your current one.</p>' : ''}
        <div><button class="pf-btn primary" data-act="start-open">${IC.run}<span>Start building</span></button></div>
      </div>`;
    root.querySelector('.pf-setup').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      buzz();
      if (b.dataset.set) {
        pick[b.dataset.set] = b.dataset.val;
        root.querySelectorAll(`[data-set="${b.dataset.set}"]`).forEach((c) => c.classList.toggle('on', c === b));
      }
      if (b.dataset.act === 'reroll') { seed = newSeed(); root.querySelector('#pf-seed').textContent = seed; }
      if (b.dataset.act === 'levels') showLevels();
      if (b.dataset.act === 'world') openLevel('open');
      if (b.dataset.act === 'start-open') {
        save.open = { v: WORLD_VERSION, settings: { ...pick }, seed, phase: 0, storage: { ...START_STORAGE }, lifetime: {}, fog: null, cam: null, hub: null, collected: [] };
        save.layouts.open = [];
        cam = null;
        openLevel('open');
      }
    });
  }

  // Order sheet for the current Open Factory milestone
  function openOrder() {
    const needs = phaseNeeds(save.open.phase, save.open.settings.pace);
    return Object.entries(needs).map(([item, total]) => ({ item, total }));
  }

  // ---------- Orders ----------
  // A level's order sheet: rate lines to hold, plus an optional total to ship. Falls back to the old single goal.
  const orderOf = (l) => l.order || [{ item: l.delivery.item, rate: l.goal }];
  const wants = (type) => orderOf(level).some((o) => o.item === type);
  const NAMES = { ore: 'Iron ore', ingot: 'Iron ingots', gear: 'Gears', coal: 'Coal', steel: 'Steel', copper: 'Copper ore', copperingot: 'Copper ingots', wire: 'Wire' };
  const nm = (i) => NAMES[i] || ITEMS[i]?.name || i;

  function bonusText(b) {
    if (!b) return 'Reach the bonus';
    if (b.type === 'time') return `Fill the order in ${b.sec >= 120 && b.sec % 60 === 0 ? b.sec / 60 + ' minutes' : b.sec + ' seconds'}`;
    if (b.type === 'rate') return `Reach ${b.rate} ${nm(b.item).toLowerCase()}/min`;
    if (b.type === 'none') return `No ${b.piece === 'merger' ? 'Merger' : b.piece === 'splitter' ? 'Splitter' : b.piece}${b.note ? ': ' + b.note : ''}`;
    if (b.type === 'max') return b.text || `At most ${b.n} ${b.piece}`;
    if (b.type === 'all') return b.text;
    return b.text || 'Bonus';
  }
  function bonusMet(b) {
    if (!b) return false;
    const count = (t) => [...pieces.values()].filter((p) => p.t === t).length;
    if (b.type === 'time') return sim.doneAt !== undefined && sim.doneAt / 4 <= b.sec;
    if (b.type === 'rate') return (sim.bestBy[b.item] || 0) >= b.rate;
    if (b.type === 'none') return count(b.piece) === 0;
    if (b.type === 'max') return count(b.piece) <= b.n;
    if (b.type === 'all') return b.parts.every(bonusMet);
    return false;
  }

  // ---------- Play screen ----------
  function openLevel(id) {
    running = false;
    sim = null;
    if (id === 'open') {
      level = generateWorld(save.open.settings, save.open.seed);
      // coal (world v4) and copper (v5) never land under something an older world already built
      const built = new Set((save.layouts.open || []).filter((p) => p.t !== 'miner').map((p) => key(p.x, p.y)));
      if (save.open.hub) built.add(key(save.open.hub.x, save.open.hub.y));
      level.deposits = level.deposits.filter((d) => !d.late || !built.has(key(d.x, d.y)));
      level.tools = toolsFor(save.open.phase);
      level.order = openOrder();
      if (save.open.phase < PHASES.length) level.hint = PHASES[save.open.phase].note;
      fog = new Uint8Array(level.w * level.h);
      if (!save.open.collected) save.open.collected = [];
      level.delivery = save.open.hub ? { ...save.open.hub, item: null } : null;
      if (save.open.fog) fogFromStr(save.open.fog); else reveal(level.landing.x, level.landing.y, 9);
      fogDirty = true;
      cam = save.open.cam ? { ...save.open.cam } : cam;
      dropMap = new Map();
      level.drops.forEach((d, i) => { if (!save.open.collected.includes(i)) dropMap.set(key(d.x, d.y), i); });
    } else { level = allLevels.find((l) => l.id === id); dropMap = new Map(); }
    meterHtml = ''; storeHtml = '';
    wallSet = new Set(level.walls.map(([x, y]) => key(x, y)));
    depMap = new Map(level.deposits.map((d) => [key(d.x, d.y), d]));
    save.current = id;
    pieces = new Map();
    (save.layouts[id] || []).forEach((p) => pieces.set(key(p.x, p.y), { ...p }));
    history = [];
    tool = level.open ? (hasHub() ? 'belt' : 'hub') : level.tools.includes('belt') ? 'belt' : level.tools[0];
    resultShown = level.open ? true : (save.progress[id]?.stars || 0) > 0;

    if (level.open) root.innerHTML = `
      <div class="pf-world pf-play">
        <canvas class="pf-canvas" id="pf-canvas"></canvas>
        <div class="wh-tl">
          <button class="wh-btn" data-act="menu" aria-label="Menu">${IC.menu}</button>
          <div class="wh-panel wh-milestone" id="pf-order"></div>
        </div>
        <div class="wh-panel wh-store" id="pf-store" role="button" aria-label="HUB storage, tap to show everything"></div>
        <div class="wh-toast" id="pf-toast"></div>
        <div class="wh-bottom">
          <div class="wh-group">
            <button class="wh-btn" data-act="undo" id="pf-undo" aria-label="Undo">${IC.undo}<span>Undo</span></button>
            <button class="wh-btn" data-tool="erase" aria-label="Dismantle">${IC.erase}<span>Dismantle</span><kbd>F</kbd></button>
          </div>
          <div class="wh-panel wh-hotbar" id="pf-hotbar"></div>
          <div class="wh-group">
            <button class="wh-btn" data-act="speed" id="pf-speed" aria-label="Speed">${IC.fast}<span>${speed}x</span></button>
            <button class="wh-btn" data-act="home" aria-label="Back to the HUB">${IC.home}</button>
            ${document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen ? `<button class="wh-btn" data-act="fullscreen" aria-label="Full screen">${IC.full}</button>` : ''}
          </div>
        </div>
        <div class="wh-buildmenu" id="pf-build" hidden></div>
        <div class="pf-result" id="pf-result" hidden></div>
      </div>`;
    else root.innerHTML = `
      <div class="pf pf-play">
        <div class="pf-top">
          ${level.open ? `<button class="pf-back" data-act="menu">${IC.menu}<span>Menu</span></button>` : `<button class="pf-back" data-act="levels">${IC.back}<span>Challenges</span></button>`}
          <div class="pf-title">
            <div class="eyebrow">${level.open ? (save.open.phase < PHASES.length ? `Milestone ${save.open.phase + 1} of ${PHASES.length}: ${PHASES[save.open.phase].name}` : 'All milestones done') : `Level ${level.id}`}</div>
            <div class="pf-h1">${level.name}</div>
          </div>
          <div class="pf-meter pf-order" id="pf-order"></div>
          <div class="pf-stars" id="pf-stars">${level.open ? '' : stars(save.progress[id]?.stars || 0)}</div>
        </div>
        <div class="pf-hint">${level.hint}</div>
        <div class="pf-stage"><canvas class="pf-canvas" id="pf-canvas"></canvas></div>
        <div class="pf-bottom ${level.tools.length > 4 ? 'crowded' : ''}">
          <div class="pf-tools">
            ${level.tools.map((t) => `<button class="pf-tool" data-tool="${t}">${IC[t]}<span>${t === 'belt' ? 'Belt' : t === 'erase' ? 'Erase' : t === 'splitter' ? 'Splitter' : t === 'miner' ? 'Miner' : t === 'merger' ? 'Merger' : MACHINES[t].name}</span>${level.open && COSTS[t] ? `<small class="pf-cost">${Object.values(COSTS[t])[0]}</small>` : ''}</button>`).join('')}
          </div>
          ${level.open ? '<div class="pf-store" id="pf-store"></div>' : '<div class="pf-count" id="pf-count"></div>'}
          <button class="pf-btn" data-act="undo" id="pf-undo">${IC.undo}<span>Undo</span></button>
          ${level.open ? '' : `<button class="pf-btn" data-act="clear">${IC.clear}<span>Clear</span></button>`}
          <button class="pf-btn" data-act="speed" id="pf-speed">${IC.fast}<span>${speed}x</span></button>
          ${level.open ? '' : `<button class="pf-btn primary" data-act="run" id="pf-run">${IC.run}<span>Run</span></button>`}
        </div>
        <div class="pf-result" id="pf-result" hidden></div>
      </div>`;

    els = {
      canvas: root.querySelector('#pf-canvas'),
      order: root.querySelector('#pf-order'),
      stars: root.querySelector('#pf-stars'),
      count: root.querySelector('#pf-count'),
      store: root.querySelector('#pf-store'),
      run: root.querySelector('#pf-run'),
      result: root.querySelector('#pf-result'),
      hotbar: root.querySelector('#pf-hotbar'),
      build: root.querySelector('#pf-build'),
      toast: root.querySelector('#pf-toast')
    };
    els.ctx = els.canvas.getContext('2d');
    els.hint = root.querySelector('.pf-hint') || els.toast;
    if (level.open) renderHotbar();

    // Replaying a cleared level: keep the old build or start from bare ground
    if (pieces.size && resultShown && !level.open) {
      els.result.innerHTML = `<div class="pf-result-card">
          <div class="eyebrow">Level ${level.id}</div>
          <div class="pf-result-title">You cleared this one</div>
          <p class="muted">Keep your factory, or start again from bare ground?</p>
          <div class="pf-result-btns">
            <button class="pf-btn" data-act="fresh">Start fresh</button>
            <button class="pf-btn primary" data-act="keep">Keep my build</button>
          </div></div>`;
      els.result.hidden = false;
    }

    root.querySelector('.pf-play').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      const t = e.target.closest('[data-tool]')?.dataset.tool;
      if (t) { tool = t; buzz(); refreshTools(); }
      if (act === 'levels') { buzz(); showLevels(); }
      if (act === 'run') { buzz(); running ? stopSim() : startSim(); }
      if (act === 'clear') { buzz(); stopSim(); pieces.clear(); persistLayout(); draw(); }
      if (act === 'undo') { buzz(); undo(); }
      if (act === 'keep') { buzz(); els.result.hidden = true; }
      if (act === 'milestone-ok' || act === 'close') { buzz(); els.result.hidden = true; }
      if (act === 'complete') { buzz(); completeMilestone(); }
      if (act === 'menu') { buzz(); showMenu(); }
      if (act === 'challenges') { buzz(); snapshotWorld(); showLevels(); }
      if (act === 'new-run') { buzz(); snapshotWorld(); showOpenSetup(); }
      if (act === 'fresh') { buzz(); els.result.hidden = true; pieces.clear(); history = []; persistLayout(); draw(); }
      if (act === 'speed') {
        buzz();
        speed = speed === 1 ? 2 : speed === 2 ? 4 : 1;
        root.querySelector('#pf-speed span').textContent = `${speed}x`;
      }
      if (act === 'next') { buzz(); const i = allLevels.indexOf(level); allLevels[i + 1] ? openLevel(allLevels[i + 1].id) : showLevels(); }
      if (act === 'build') { buzz(); toggleBuild(); }
      if (act === 'home') { buzz(); recenter(); }
      if (act === 'fullscreen') { buzz(); toggleFullscreen(); }
      if (e.target.closest('#pf-store') && world()) { buzz(); storeAll = !storeAll; updateStore(); }
      const tab = e.target.closest('[data-tab]')?.dataset.tab;
      if (tab) { buzz(); buildTab = tab; renderBuild(); }
      const pick = e.target.closest('[data-pick]');
      if (pick && !pick.disabled) { buzz(); tool = pick.dataset.pick; els.build.hidden = true; refreshTools(); flash(`${bname(tool)} selected${COSTS[tool] && Object.keys(COSTS[tool]).length ? ` · costs ${costText(COSTS[tool])}` : ''}`); }
      if (act === 'keep') { buzz(); els.result.hidden = true; }
    });

    const c = els.canvas;
    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);
    c.addEventListener('wheel', onWheel, { passive: false });
    c.addEventListener('contextmenu', (e) => e.preventDefault());
    pointers.clear(); gesture = null; pendingTap = null;
    if (level.open) {
      // the world keeps everything it had: items on belts, machines mid-job
      sim = { tick: 0, deliveries: [], hold: 0, best: 0, bestBy: {}, shipped: {}, wrongAt: -99 };
      for (const p of pieces.values()) {
        p.buf = p.buf || 0; p.prog = p.prog || 0; p.out = p.out || null; p.hold = p.hold || null; p.rr = p.rr || 0;
      }
      running = true;
    }

    refreshTools();
    updateCount();
    root.querySelector('#pf-undo').disabled = true;
    if (level.open && !save.open.welcomed) { save.open.welcomed = true; showWelcome(); }
    updateMeter();
    requestAnimationFrame(draw);
  }

  function refreshTools() {
    root.querySelectorAll('.pf-tool, .wh-slot, .wh-btn[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
  }

  // ---------- World HUD ----------
  // the real game art for each buildable, line icon as fallback
  const ART = { hub: 'hub', miner: 'miner', belt: 'belt', smelter: 'smelter', press: 'assembler', foundry: 'foundry', wiremill: 'wiremill', splitter: 'splitterhub', merger: 'mergerhub' };
  const pic = (id, cls) => (ART[id] ? `<img class="${cls}" src="${new URL(`./art/${ART[id]}.png`, import.meta.url).href}" alt="">` : IC[id]);
  function renderHotbar() {
    if (!els.hotbar) return;
    const slots = hotbar();
    els.hotbar.innerHTML = slots.map((id, i) => {
      const c = COSTS[id] || {};
      const n = Object.values(c)[0];
      return `<button class="wh-slot" data-tool="${id}" aria-label="${bname(id)}">${pic(id, 'wh-slot-art')}<span>${bname(id)}</span>${n ? `<small class="wh-cost">${n}</small>` : ''}<kbd>${i + 1}</kbd></button>`;
    }).join('') + `<button class="wh-buildbtn" data-act="build">${IC.build}<span>Build</span><kbd>Q</kbd></button>`;
    refreshTools();
  }
  function toggleBuild(force) {
    const open = force !== undefined ? force : els.build.hidden;
    if (open) renderBuild();
    els.build.hidden = !open;
  }
  function renderBuild() {
    const cards = BUILD.filter((b) => b.tab === buildTab).map((b) => {
      const locked = !unlockedB(b);
      const built = b.id === 'hub' && hasHub();
      const needHub = b.id !== 'hub' && !hasHub();
      const c = COSTS[b.id] || {};
      const off = locked || built || needHub;
      const why = built ? 'Already built' : needHub ? 'Build your HUB first' : locked ? `Unlocks at milestone ${b.unlock + 1}: ${PHASES[b.unlock].name}` : Object.keys(c).length ? `Costs ${costText(c)}` : 'Free';
      return `<button class="wh-item ${off ? 'locked' : ''} ${tool === b.id ? 'on' : ''}" data-pick="${b.id}" ${off ? 'disabled' : ''}>
          <div class="wh-item-icon">${pic(b.id, 'wh-item-art')}${locked ? `<span class="wh-lock">${IC.lock}</span>` : ''}</div>
          <div class="wh-item-name">${b.name}</div>
          <div class="wh-item-desc">${b.desc}</div>
          <div class="wh-item-cost">${why}</div>
        </button>`;
    }).join('');
    els.build.innerHTML = `<div class="wh-build-card">
        <div class="wh-build-head">
          <div class="wh-tabs">${TABS.map((t) => `<button class="wh-tab ${t === buildTab ? 'on' : ''}" data-tab="${t}">${t}</button>`).join('')}</div>
          <button class="wh-btn" data-act="build" aria-label="Close">${IC.close}</button>
        </div>
        <div class="wh-grid">${cards}</div>
      </div>`;
  }
  function recenter() {
    const c = els.canvas, t = level.delivery || level.landing;
    cam = { cell: cam.cell, x: c.clientWidth / 2 - (t.x + 0.5) * cam.cell, y: c.clientHeight / 2 - (t.y + 0.5) * cam.cell };
    draw();
  }
  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else (el.requestFullscreen || el.webkitRequestFullscreen)?.call(el);
  }
  // PC shortcuts: Q build menu, F dismantle, 1-9 hotbar, Esc closes things
  function onKey(e) {
    if (!world() || !els.canvas || e.target.closest?.('input, textarea')) return;
    const k = e.key.toLowerCase();
    if (k === 'q') { toggleBuild(); e.preventDefault(); }
    else if (k === 'f') { tool = 'erase'; refreshTools(); flash('Dismantle: tap or drag over pieces for a full refund'); }
    else if (k === 'escape') { if (!els.build.hidden) toggleBuild(false); else if (!els.result.hidden) els.result.hidden = true; }
    else if (/^[1-9]$/.test(k)) { const id = hotbar()[+k - 1]; if (id) { tool = id; refreshTools(); } }
  }

  function updateCount() {
    if (world()) { updateStore(); return; }
    if (!els.count) return;
    const n = pieces.size;
    els.count.innerHTML = level.open ? `<b class="ok">${n}</b><span> pieces</span>` : `<b class="${n <= level.par ? 'ok' : ''}">${n}</b><span> pieces · par ${level.par}</span>`;
  }

  function persistLayout(fromUndo = false) {
    const next = [...pieces.values()].map(({ t, x, y, d }) => ({ t, x, y, d }));
    const prev = save.layouts[level.id] || [];
    if (!fromUndo && JSON.stringify(prev) !== JSON.stringify(next)) {
      history.push(prev);
      if (history.length > 60) history.shift();
    }
    save.layouts[level.id] = next;
    updateCount();
    const u = root.querySelector('#pf-undo');
    if (u) u.disabled = history.length === 0;
  }

  function undo() {
    const prev = history.pop();
    if (!prev) return;
    if (world()) {
      // undo changes what is built, so settle the bill: refund what goes, pay for what comes back
      const sum = (list) => list.reduce((acc, p) => { for (const [k, v] of Object.entries(COSTS[p.t] || {})) acc[k] = (acc[k] || 0) + v; return acc; }, {});
      const now = sum([...pieces.values()]), then = sum(prev);
      const delta = {};
      for (const k of new Set([...Object.keys(now), ...Object.keys(then)])) delta[k] = (then[k] || 0) - (now[k] || 0);
      const short = Object.entries(delta).filter(([k, v]) => v > have(k));
      if (short.length) { history.push(prev); flash(`Undo needs ${costText(Object.fromEntries(short))}`); return; }
      pay(delta);
    }
    if (running && !level.open) stopSim();
    pieces = new Map();
    prev.forEach((p) => pieces.set(key(p.x, p.y), freshPiece({ ...p })));
    persistLayout(true);
    draw();
  }

  // ---------- Geometry ----------
  function layout() {
    const c = els.canvas;
    const w = c.clientWidth, h = c.clientHeight;
    if (level.open) {
      if (!cam) { const cell = 56, t = level.delivery || level.landing; cam = { cell, x: w / 2 - (t.x + 0.5) * cell, y: h / 2 - (t.y + 0.5) * cell }; }
      clampCam(w, h);
      return { w, h, cell: cam.cell, ox: cam.x, oy: cam.y };
    }
    const cell = Math.floor(Math.min(w / level.w, h / level.h));
    return { w, h, cell, ox: Math.floor((w - cell * level.w) / 2), oy: Math.floor((h - cell * level.h) / 2) };
  }
  // Keep at least part of the map on screen
  function clampCam(w, h) {
    const bw = cam.cell * level.w, bh = cam.cell * level.h, m = cam.cell * 2;
    cam.x = bw < w ? (w - bw) / 2 : Math.min(m, Math.max(w - bw - m, cam.x));
    cam.y = bh < h ? (h - bh) / 2 : Math.min(m, Math.max(h - bh - m, cam.y));
  }
  // New pieces in a running factory need their working state
  function freshPiece(p) { p.buf = 0; p.prog = 0; p.out = null; p.hold = null; p.rr = 0; return p; }
  function cellAt(e) {
    const r = els.canvas.getBoundingClientRect();
    const { cell, ox, oy } = layout();
    return { x: Math.floor((e.clientX - r.left - ox) / cell), y: Math.floor((e.clientY - r.top - oy) / cell) };
  }

  // ---------- Editing ----------
  function edited() {
    if (level.open) { for (const p of pieces.values()) if (p.buf === undefined) freshPiece(p); }
    else if (running) stopSim();
    persistLayout();
  }

  function onDown(e) {
    e.preventDefault();
    els.canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (world() && e.pointerType === 'mouse' && e.button !== 0) {
      gesture = { mouse: true, mx: e.clientX, my: e.clientY, cam: { ...cam } };
      return;
    }
    if (level.open && pointers.size === 2) {
      // second finger: this is a pan or zoom, not building
      drag = null; pendingTap = null;
      const [a, b] = [...pointers.values()];
      gesture = { mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, cam: { ...cam } };
      draw();
      return;
    }
    if (gesture || pointers.size > 2) return;
    const p = cellAt(e);
    if (!inside(p.x, p.y)) return;
    if (world() && !els.build.hidden) toggleBuild(false);
    if (world() && dropAt(p.x, p.y) !== undefined) {
      if (isRevealed(p.x, p.y)) collectDrop(dropAt(p.x, p.y));
      return;
    }
    if (level.open && tool !== 'belt') { pendingTap = p; if (tool === 'erase') drag = { erase: true, pending: true }; return; }
    if (tool === 'erase') { drag = { erase: true }; erase(p); return; }
    if (depositAt(p.x, p.y) && isRevealed(p.x, p.y) && tool !== 'erase' && !pieces.has(key(p.x, p.y))) { placeAt(p, 'miner'); return; }   // tapping a deposit builds a Miner
    if (MACHINES[tool] || tool === 'splitter' || tool === 'merger' || tool === 'miner') { placeMachine(p); return; }
    drag = { path: [p] };
    draw();
  }

  // Mouse: wheel zooms around the cursor, right or middle button drags the map
  function onWheel(e) {
    if (!world()) return;
    e.preventDefault();
    const r = els.canvas.getBoundingClientRect();
    const mx = e.clientX - r.left, my = e.clientY - r.top;
    const cell = Math.max(10, Math.min(110, cam.cell * Math.exp(-e.deltaY * 0.0015)));
    const wx = (mx - cam.x) / cam.cell, wy = (my - cam.y) / cam.cell;
    cam = { cell, x: mx - wx * cell, y: my - wy * cell };
    draw();
  }

  function onMove(e) {
    if (pointers.has(e.pointerId)) pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (gesture && gesture.mouse) {
      cam = { cell: gesture.cam.cell, x: gesture.cam.x + e.clientX - gesture.mx, y: gesture.cam.y + e.clientY - gesture.my };
      draw();
      return;
    }
    if (gesture) {
      if (pointers.size < 2) return;
      const [a, b] = [...pointers.values()];
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const cell = Math.max(10, Math.min(110, gesture.cam.cell * (Math.hypot(a.x - b.x, a.y - b.y) / gesture.dist)));
      const r = els.canvas.getBoundingClientRect();
      const wx = (gesture.mx - r.left - gesture.cam.x) / gesture.cam.cell, wy = (gesture.my - r.top - gesture.cam.y) / gesture.cam.cell;
      cam = { cell, x: mx - r.left - wx * cell, y: my - r.top - wy * cell };
      draw();
      return;
    }
    if (!drag) return;
    const p = cellAt(e);
    if (drag.erase) {
      if (drag.pending) { if (pendingTap && (p.x !== pendingTap.x || p.y !== pendingTap.y)) { erase(pendingTap); pendingTap = null; drag.pending = false; } else return; }
      if (inside(p.x, p.y)) erase(p);
      return;
    }
    const path = drag.path;
    let last = path[path.length - 1];
    if (p.x === last.x && p.y === last.y) return;
    // Backtrack
    const prev = path[path.length - 2];
    if (prev && prev.x === p.x && prev.y === p.y) { path.pop(); draw(); return; }
    // Step one cell at a time toward the finger
    while (last.x !== p.x || last.y !== p.y) {
      const dx = Math.sign(p.x - last.x), dy = Math.sign(p.y - last.y);
      const next = Math.abs(p.x - last.x) >= Math.abs(p.y - last.y) ? { x: last.x + dx, y: last.y } : { x: last.x, y: last.y + dy };
      if (!inside(next.x, next.y)) break;
      path.push(next);
      last = next;
    }
    draw();
  }

  function onUp(e) {
    pointers.delete(e?.pointerId);
    if (gesture) { if (pointers.size === 0) gesture = null; return; }
    if (pendingTap) {
      const p = pendingTap; pendingTap = null;
      if (tool === 'erase') { drag = null; erase(p); return; }
      if (depositAt(p.x, p.y) && !pieces.has(key(p.x, p.y))) placeAt(p, 'miner');
      else placeMachine(p);
      return;
    }
    if (!drag) return;
    const d = drag;
    drag = null;
    if (d.erase) { draw(); return; }
    const path = d.path;
    if (path.length === 1) {
      // Tap: place a belt facing right, or rotate an existing belt
      const { x, y } = path[0];
      const k = key(x, y);
      const cur = pieces.get(k);
      if (cur) cur.d = (cur.d + 1) % 4;
      else if (!fixed(x, y) && !depositAt(x, y)) {
        if (world() && !hasHub()) { flash('Build your HUB first: tap Build, then HUB'); return; }
        if (!isRevealed(x, y)) { flash('You have not reached that far yet. Build out toward it first.'); return; }
        if (world() && !affords(COSTS.belt)) { flash('Not enough ingots for a belt'); return; }
        if (world()) { pay(COSTS.belt); reveal(x, y, 4); }
        pieces.set(k, { t: 'belt', x, y, d: 0 });
      }
      buzz(8);
      edited(); draw();
      return;
    }
    if (world() && !hasHub()) { flash('Build your HUB first: tap Build, then HUB'); draw(); return; }
    for (let i = 0; i < path.length; i++) {
      const { x, y } = path[i];
      const next = path[i + 1], prev = path[i - 1];
      let dir;
      if (next) dir = DX.findIndex((v, j) => v === next.x - x && DY[j] === next.y - y);
      else dir = DX.findIndex((v, j) => v === x - prev.x && DY[j] === y - prev.y);
      if (fixed(x, y)) continue;
      const cur = pieces.get(key(x, y));
      if (cur && cur.t !== 'belt') { cur.d = dir; continue; }   // drag through a machine sets its output side
      if (depositAt(x, y)) continue;                             // only Miners go on deposits
      if (cur && !next) continue;                                // ending on a belt joins that line, keeps its direction
      if (world() && !cur) {
        // a dragged belt can push into the dark: each new tile is paid for and uncovers what is around it
        if (!isRevealed(x, y) && !(prev && isRevealed(prev.x, prev.y))) { flash('You have not reached that far yet'); break; }
        if (!affords(COSTS.belt)) { flash('Out of ingots: the belt stops here'); break; }
        pay(COSTS.belt);
        reveal(x, y, 4);
      }
      pieces.set(key(x, y), { t: 'belt', x, y, d: dir });
    }
    buzz(10);
    edited(); draw();
  }

  function placeMachine(p) { placeAt(p, tool); }

  let flashTimer = null;
  function flash(text) {
    if (world() && els.toast) {
      els.toast.textContent = text;
      els.toast.classList.add('show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2600);
      return;
    }
    if (!els.hint) return;
    els.hint.textContent = text;
    els.hint.classList.add('flash');
    clearTimeout(flashTimer);
    flashTimer = setTimeout(() => { els.hint.textContent = level.hint; els.hint.classList.remove('flash'); }, 1800);
  }

  function placeAt(p, t) {
    if (fixed(p.x, p.y)) return;
    if (!isRevealed(p.x, p.y)) { flash('You have not reached that far yet. Build out toward it first.'); return; }
    if (world() && t === 'hub') {
      if (hasHub()) { flash('You already have a HUB'); return; }
      if (depositAt(p.x, p.y) || pieces.has(key(p.x, p.y))) { flash('Put the HUB on open ground'); return; }
      save.open.hub = { x: p.x, y: p.y };
      level.delivery = { x: p.x, y: p.y, item: null };
      reveal(p.x, p.y, 9);
      buzz(40);
      tool = 'belt';
      renderHotbar(); meterHtml = ''; updateMeter();
      flash('HUB built. Now tap an ore deposit to build a Miner.');
      draw();
      return;
    }
    if (world() && !hasHub()) { flash('Build your HUB first: tap Build, then HUB'); return; }
    if ((t === 'miner') !== !!depositAt(p.x, p.y)) { flash(t === 'miner' ? 'Miners go on ore deposits' : 'Only Miners go on deposits'); return; }
    const k = key(p.x, p.y);
    const cur = pieces.get(k);
    if (cur && cur.t === t) cur.d = (cur.d + 1) % 4;
    else {
      if (world()) {
        // swapping a piece refunds the old one first
        if (cur) pay(costOf(cur.t), -1);
        if (!affords(costOf(t))) { if (cur) pay(costOf(cur.t)); flash(`Not enough in storage: a ${t === 'miner' ? 'Miner' : t[0].toUpperCase() + t.slice(1)} needs ${costText(costOf(t))}`); return; }
        pay(costOf(t));
        reveal(p.x, p.y, 4);
      }
      pieces.set(k, { t, x: p.x, y: p.y, d: cur ? cur.d : 0 });
    }
    buzz(10);
    edited(); draw();
  }

  function erase(p) {
    const cur = pieces.get(key(p.x, p.y));
    if (!cur) return;
    pieces.delete(key(p.x, p.y));
    if (world()) pay(costOf(cur.t), -1);   // full refund
    buzz(6); edited(); draw();
  }

  // ---------- Simulation ----------
  function resetSim() {
    for (const p of pieces.values()) { delete p.item; p.buf = 0; p.prog = 0; p.out = null; p.hold = null; p.rr = 0; }
    sim = { tick: 0, deliveries: [], hold: 0, best: 0, bestBy: {}, shipped: {}, wrongAt: -99 };
  }

  function startSim() {
    resetSim();
    running = true;
    if (els.run) { els.run.innerHTML = `${IC.stop}<span>Stop</span>`; els.run.classList.remove('primary'); }
    lastT = performance.now(); acc = 0;
  }

  function stopSim() {
    running = false;
    if (sim) resetSim();
    if (els.run) { els.run.innerHTML = `${IC.run}<span>Run</span>`; els.run.classList.add('primary'); }
    updateMeter();
  }

  function deliver(type) {
    if (level.open) {
      save.open.storage[type] = have(type) + 1;
      save.open.lifetime[type] = (save.open.lifetime[type] || 0) + 1;
      (sim.arrived || (sim.arrived = [])).push({ t: sim.tick, type });
      return;
    }
    if (wants(type)) { sim.deliveries.push({ t: sim.tick, type }); sim.shipped[type] = (sim.shipped[type] || 0) + 1; }
    else sim.wrongAt = sim.tick;
  }

  // Try to hand an item from tile (x,y) out of its side d. Returns true if something took it.
  function pushTo(x, y, d, type) {
    const tx = x + DX[d], ty = y + DY[d];
    if (isDelivery(tx, ty)) { deliver(type); return true; }
    const t = pieces.get(key(tx, ty));
    if (!t) return false;
    const fromBack = x === t.x - DX[t.d] && y === t.y - DY[t.d];
    if (t.t === 'belt') {
      if (t.item) return false;
      const side = DX.findIndex((v, j) => v === x - t.x && DY[j] === y - t.y);
      if (side !== feedSide(t)) return false;
      t.item = { type, px: x, py: y };
      return true;
    }
    if (t.t === 'merger') {
      const fromFront = x === t.x + DX[t.d] && y === t.y + DY[t.d];
      if (fromFront || t.hold) return false;
      t.hold = { type };
      return true;
    }
    if (t.t === 'splitter') {
      if (!fromBack || t.hold) return false;
      t.hold = { type };
      return true;
    }
    const m = MACHINES[t.t];
    if (!m) return false;
    const fromFront = x === t.x + DX[t.d] && y === t.y + DY[t.d];
    if (m.in) {
      // Foundry style: any ingredient through the back or either side, up to two batches of each
      if ((m.sides ? fromFront : !fromBack) || !m.in[type]) return false;
      if (!t.buf || typeof t.buf !== 'object') t.buf = {};
      if ((t.buf[type] || 0) >= m.in[type] * 2) return false;
      t.buf[type] = (t.buf[type] || 0) + 1;
      return true;
    }
    if (!fromBack || t.buf >= m.need * 2) return false;
    if (m.recipes) {
      // one ore at a time: a different ore waits until the last batch has gone in
      if (!m.recipes[type] || (t.buf > 0 && t.feed !== type)) return false;
      t.feed = type; t.buf++; return true;
    }
    if (type === m.input) { t.buf++; return true; }
    return false;
  }

  const canStart = (p, m) => (m.in ? Object.entries(m.in).every(([k, n]) => ((p.buf && p.buf[k]) || 0) >= n) : p.buf >= m.need);

  // The one side a belt takes items from: straight from behind, else a single corner.
  // Two lines hitting one belt jam; joining lines needs a Merger.
  function feedSide(p) {
    const ins = inputsOf(p);
    const back = (p.d + 2) % 4;
    if (ins.includes(back)) return back;
    return ins.length === 1 ? ins[0] : -1;
  }

  // A splitter's outputs, in turn order: front, then its two sides
  const splitSides = (p) => [p.d, (p.d + 1) % 4, (p.d + 3) % 4];

  function step() {
    const s = sim;
    s.tick++;
    const moved = new Set();
    for (const b of pieces.values()) if (b.item) { b.item.px = b.x; b.item.py = b.y; }

    // 1. Belts move items one tile, whole lines move together
    let changed = true, passes = 0;
    while (changed && passes++ < 200) {
      changed = false;
      for (const b of pieces.values()) {
        if (b.t !== 'belt' || !b.item || moved.has(b.item)) continue;
        const tx = b.x + DX[b.d], ty = b.y + DY[b.d];
        if (isDelivery(tx, ty)) { deliver(b.item.type); moved.add(b.item); b.item = null; changed = true; continue; }
        const t = pieces.get(key(tx, ty));
        if (!t) continue;
        if (t.t === 'belt') {
          if (!t.item && feedSide(t) === (b.d + 2) % 4) { t.item = b.item; t.item.px = b.x; t.item.py = b.y; moved.add(t.item); b.item = null; changed = true; }
        } else {
          // machines and splitters take input only from the back
          const type = b.item.type;
          if (pushTo(b.x, b.y, b.d, type)) { moved.add(b.item); b.item = null; changed = true; }
        }
      }
    }

    // 2. Machines push output and work
    for (const p of pieces.values()) {
      const m = MACHINES[p.t];
      if (!m) continue;
      // a machine that makes more than one (the Wire mill) sends them out one per tick
      if (p.out && pushTo(p.x, p.y, p.d, p.out)) { if (p.outLeft > 0) p.outLeft--; else p.out = null; }
      if (!p.out) {
        if (p.prog === 0 && canStart(p, m)) {
          if (m.in) for (const [k, n] of Object.entries(m.in)) p.buf[k] -= n; else p.buf -= m.need;
          p.making = m.recipes ? m.recipes[p.feed] || m.output : m.output;
          p.prog = 1;
        }
        else if (p.prog > 0) p.prog++;
        if (p.prog >= m.time) { p.out = p.making || m.output; p.outLeft = (m.make || 1) - 1; p.prog = 0; }
      }
      // a two-ingredient machine sitting on half a batch counts how long it has been starved
      if (m.in) {
        const partial = p.buf && typeof p.buf === 'object' && Object.values(p.buf).some((v) => v > 0);
        p.wait = !p.out && p.prog === 0 && partial && !canStart(p, m) ? (p.wait || 0) + 1 : 0;
      }
    }

    // 2b. Splitters deal items out in turn, skipping outputs that are full
    for (const p of pieces.values()) {
      if (p.t !== 'splitter' || !p.hold) continue;
      const sides = splitSides(p);
      for (let k = 0; k < 3; k++) {
        const i = (p.rr + k) % 3;
        if (pushTo(p.x, p.y, sides[i], p.hold.type)) { p.hold = null; p.rr = (i + 1) % 3; break; }
      }
    }

    // 2c. Mergers send what they hold out the front
    for (const p of pieces.values()) {
      if (p.t === 'merger' && p.hold && pushTo(p.x, p.y, p.d, p.hold.type)) p.hold = null;
    }

    // 3. Miners dig at their deposit's rate and push out the front
    for (const p of pieces.values()) {
      if (p.t !== 'miner') continue;
      const dep = depositAt(p.x, p.y);
      if (!dep) continue;
      if (!p.out && s.tick % dep.every === 0) p.out = dep.item;
      if (p.out && pushTo(p.x, p.y, p.d, p.out)) p.out = null;
    }

    // 4. The world has no goal to check: milestones are paid by hand from storage
    if (level.open) return;

    // 4. Rate and goal
    while (s.deliveries.length && s.deliveries[0].t <= s.tick - WINDOW) s.deliveries.shift();
    if (s.tick >= WINDOW) {
      let allRates = true;
      for (const o of orderOf(level)) {
        const r = rateOf(o.item);
        s.bestBy[o.item] = Math.max(s.bestBy[o.item] || 0, r);
        if (o.rate && r < o.rate) allRates = false;
      }
      s.best = Math.max(s.best, rateOf(orderOf(level)[0].item));
      s.hold = allRates ? s.hold + 1 : 0;
      const totalsMet = orderOf(level).every((o) => !o.total || (s.shipped[o.item] || 0) >= o.total);
      if (s.hold >= HOLD && totalsMet) {
        if (s.doneAt === undefined) s.doneAt = s.tick;
        award();
      }
    }
  }

  function completeMilestone() {
    const o = save.open;
    if (o.phase >= PHASES.length) return;
    const needs = phaseNeeds(o.phase, o.settings.pace);
    if (!affords(needs)) return;
    pay(needs);
    const done = PHASES[o.phase];
    o.phase++;
    level.tools = toolsFor(o.phase);
    level.order = o.phase < PHASES.length ? openOrder() : [];
    buzz(40);
    const unlocked = done.unlock.map((t) => (t === 'splitter' ? 'Splitter' : t === 'merger' ? 'Merger' : MACHINES[t]?.name || t));
    const last = o.phase >= PHASES.length;
    // rebuild the tool bar and labels, keep the factory running
    const keepCam = cam;
    openLevelKeep();
    cam = keepCam;
    if (o.phase < PHASES.length) level.hint = PHASES[o.phase].note;
    els.result.innerHTML = `<div class="pf-result-card">
        <div class="eyebrow">Milestone reached</div>
        <div class="pf-result-title">${done.name}</div>
        <p class="muted">${last ? 'Every milestone is done. Your factory keeps running, so build as big as you like.' : `Unlocked: <b>${unlocked.join(', ') || 'nothing new'}</b>. Next: ${PHASES[o.phase].name}.`}</p>
        <div class="pf-result-btns">
          ${last ? '<button class="pf-btn" data-act="new-run">New world</button>' : ''}
          <button class="pf-btn primary" data-act="milestone-ok">Keep building</button>
        </div></div>`;
    els.result.hidden = false;
  }
  // Re-render the play screen for the current Open Factory state without losing the running factory
  function openLevelKeep() {
    snapshotWorld();
    const keep = pieces, keepSim = sim, keepSpeed = speed, keepTool = tool, keepHist = history;
    openLevel('open');
    pieces = keep; sim = keepSim; speed = keepSpeed; history = keepHist;
    tool = keepTool;
    running = true;
    root.querySelector('#pf-speed span').textContent = `${speed}x`;
    renderHotbar();
    refreshTools(); updateCount(); updateMeter();
  }

  function showMenu() {
    els.result.innerHTML = `<div class="pf-result-card">
        <div class="eyebrow">Your factory · seed ${save.open.seed}</div>
        <div class="pf-result-title">Menu</div>
        <p class="muted">${Object.entries(save.open.lifetime).map(([k, v]) => `${v} ${nm(k).toLowerCase()}`).join(' · ') || 'Nothing shipped yet'}${Object.keys(save.open.lifetime).length ? ' shipped so far' : ''}</p>
        <div class="pf-result-btns pf-menu-btns">
          <button class="pf-btn" data-act="challenges">Challenges</button>
          <button class="pf-btn" data-act="new-run">New world</button>
          <button class="pf-btn primary" data-act="close">Back to building</button>
        </div></div>`;
    els.result.hidden = false;
  }
  function showWelcome() {
    els.result.innerHTML = `<div class="pf-result-card">
        <div class="eyebrow">Your factory</div>
        <div class="pf-result-title">You have landed</div>
        <p class="muted">First, build your HUB somewhere near the landing site. It is your base: everything it receives goes into storage, and storage pays for everything you build. You start with ${costText(START_STORAGE)}.<br>Then tap ore deposits to build Miners, belt the ore home, and pay off milestones to unlock new machines.<br>The world is dark past what you have built. Belt your way out to find richer deposits and supply drops.<br>Two fingers move and zoom the map. On a computer: mouse wheel zooms, right-drag moves, Q opens Build.</p>
        <div class="pf-result-btns"><button class="pf-btn primary" data-act="close">Start building</button></div></div>`;
    els.result.hidden = false;
  }

  function rateOf(item) {
    if (!sim || sim.tick < WINDOW) return null;
    return Math.round(sim.deliveries.filter((d) => d.type === item).length * (240 / WINDOW));
  }
  const currentRate = () => rateOf(orderOf(level)[0].item);

  function award() {
    // Each star is earned on its own and kept, so a lean build and a clever build can both count
    const now = [true, pieces.size <= level.par, bonusMet(level.bonus)];
    const old = save.progress[level.id] || {};
    const had = old.got || [!!old.stars, false, false];
    const got = now.map((v, i) => v || had[i]);
    const n = got.filter(Boolean).length;
    const prev = old.stars || 0;
    if (n > prev || got.some((v, i) => v && !had[i])) {
      save.progress[level.id] = { stars: Math.max(n, prev), got };
      els.stars.innerHTML = stars(Math.max(n, prev));
    }
    if (!resultShown || n > prev) {
      resultShown = true;
      showResult(n);
    }
  }

  function showResult(n) {
    const kept = save.progress[level.id]?.got || [];
    const hasNext = !!allLevels[allLevels.indexOf(level) + 1];
    els.result.innerHTML = `
      <div class="pf-result-card">
        <div class="eyebrow">Level ${level.id} cleared</div>
        <div class="pf-result-stars">${stars(n, 44)}</div>
        <ul class="pf-checks">
          <li class="on">${IC.star(true, 18)}<span>Fill the order</span></li>
          <li class="${pieces.size <= level.par || kept[1] ? 'on' : ''}">${IC.star(pieces.size <= level.par || kept[1], 18)}<span>Use ${level.par} pieces or fewer (you used ${pieces.size})${pieces.size > level.par && kept[1] ? ' (earned before)' : ''}</span></li>
          <li class="${bonusMet(level.bonus) || kept[2] ? 'on' : ''}">${IC.star(bonusMet(level.bonus) || kept[2], 18)}<span>${bonusText(level.bonus)}${!bonusMet(level.bonus) && kept[2] ? ' (earned before)' : ''}${level.bonus?.type === 'time' ? ` (took ${Math.round(sim.doneAt / 4)}s)` : level.bonus?.type === 'rate' ? ` (best ${sim.bestBy[level.bonus.item] || 0})` : ''}</span></li>
        </ul>
        <div class="pf-result-btns">
          <button class="pf-btn" data-act="keep">Keep tuning</button>
          <button class="pf-btn primary" data-act="next">${hasNext ? 'Next level' : 'All levels'}</button>
        </div>
      </div>`;
    els.result.hidden = false;
    buzz(30);
  }

  // Order sheet: one row per line, filling as the factory runs
  function updateMeter() {
    if (!els.order) return;
    if (level.open) {
      const o = save.open;
      let html;
      if (!hasHub()) html = `<div class="wh-m-head"><span>First step</span></div><div class="wh-m-title">Build your HUB</div><div class="wh-m-note">Tap HUB in the bar below, then tap open ground near the landing site.</div>`;
      else if (o.phase >= PHASES.length) html = `<div class="wh-m-head"><span>All milestones done</span></div><div class="wh-m-note">${Object.entries(o.lifetime).map(([k, v]) => `${v} ${nm(k).toLowerCase()}`).join(' · ')} shipped</div>`;
      else {
        const needs = phaseNeeds(o.phase, o.settings.pace);
        const ready = affords(needs);
        html = `<div class="wh-m-head"><span>Milestone ${o.phase + 1} of ${PHASES.length}</span></div><div class="wh-m-title">${PHASES[o.phase].name}</div>` + Object.entries(needs).map(([item, total]) => {
          const n = have(item), pct = Math.min(100, (n / total) * 100);
          return `<div class="pf-line"><span class="pf-line-name">${nm(item)} in storage</span><span class="pf-line-val"><b>${Math.min(n, total)}</b> / ${total}</span><div class="pf-bar"><div class="pf-bar-fill ${n >= total ? 'ok' : ''}" style="width:${pct}%"></div></div></div>`;
        }).join('') + `<div class="wh-m-note">${PHASES[o.phase].note}</div><div class="pf-milestone-row"><span class="wh-unlocks"><b>Unlocks:</b> ${PHASES[o.phase].unlock.map((t) => (t === 'splitter' ? 'Splitter' : t === 'merger' ? 'Merger' : MACHINES[t]?.name || t)).join(', ') || (o.phase + 1 < PHASES.length ? `nothing new, next is ${PHASES[o.phase + 1].name}` : 'the finish line')}</span>${ready ? '<button class="pf-btn primary pf-complete" data-act="complete">Complete milestone</button>' : ''}</div>`;
      }
      if (html !== meterHtml) { els.order.innerHTML = html; meterHtml = html; }
      updateStore();
      return;
    }
    const rows = [];
    for (const o of orderOf(level)) {
      if (o.rate) {
        const r = running ? rateOf(o.item) : null;
        const pct = r ? Math.min(100, (r / o.rate) * 100) : 0;
        const label = !running ? '' : r === null ? 'measuring' : `<b>${r}</b>`;
        rows.push(`<div class="pf-line"><span class="pf-line-name">${nm(o.item)}</span><span class="pf-line-val">${label}${label ? ' / ' : ''}${o.rate}/min</span><div class="pf-bar"><div class="pf-bar-fill ${r !== null && r >= o.rate ? 'ok' : ''}" style="width:${pct}%"></div></div></div>`);
      }
      if (o.total) {
        const n = sim ? sim.shipped[o.item] || 0 : 0;
        const pct = Math.min(100, (n / o.total) * 100);
        rows.push(`<div class="pf-line"><span class="pf-line-name">Ship ${nm(o.item).toLowerCase()}</span><span class="pf-line-val">${running ? `<b>${Math.min(n, o.total)}</b> / ` : ''}${o.total}</span><div class="pf-bar"><div class="pf-bar-fill ${n >= o.total ? 'ok' : ''}" style="width:${pct}%"></div></div></div>`);
      }
    }
    if (level.bonus) rows.push(`<div class="pf-bonus">${IC.star(!!(save.progress[level.id]?.got || [])[2], 13)}<span>Bonus: ${bonusText(level.bonus)}</span></div>`);
    els.order.innerHTML = rows.join('');
  }

  // Storage chips in the tool bar
  function updateStore() {
    if (!els.store) return;
    // arrivals over the last WINDOW ticks, shown as items per minute
    const arr = sim && sim.arrived ? (sim.arrived = sim.arrived.filter((d) => sim.tick - d.t < WINDOW)) : [];
    const rate = (k) => Math.round(arr.filter((d) => d.type === k).length * (240 / WINDOW));
    const all = ['ingot', 'ore', 'gear', 'coal', 'steel', 'copper', 'copperingot', 'wire'].filter((k) => k === 'ingot' || have(k) || save.open.lifetime[k]);
    // by default only what matters now: iron ingots, anything arriving, anything the milestone needs, and build materials on hand
    const needs = PHASES[save.open.phase] ? phaseNeeds(save.open.phase, save.open.settings.pace) : {};
    const keyItem = (k) => k === 'ingot' || rate(k) > 0 || needs[k] || (['gear', 'steel'].includes(k) && have(k) > 0);
    const items = storeAll ? all : all.filter(keyItem);
    const hidden = all.length - items.length;
    const more = hidden ? `<span class="wh-store-more">+${hidden} more</span>` : storeAll && all.some((k) => !keyItem(k)) ? '<span class="wh-store-more">less</span>' : '';
    const html = `<div class="wh-m-head"><span>${hasHub() ? 'HUB storage' : 'Landing kit'}</span>${more}</div><div class="wh-store-row">` + items.map((k) => {
      const r = rate(k);
      return `<span class="pf-chip-store ${k === 'ingot' && have(k) < 10 ? 'low' : ''}" title="${nm(k)}"><img src="${new URL(`./art/${k}.png`, import.meta.url).href}" alt="${nm(k)}"><span class="wh-chip-n"><b>${have(k)}</b>${r ? `<small>+${r}/min</small>` : ''}</span></span>`;
    }).join('') + '</div>';
    if (html !== storeHtml) { els.store.innerHTML = html; storeHtml = html; }
  }

  // ---------- Drawing ----------
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  // Sides of a tile that something flows into
  function inputsOf(p) {
    const out = [];
    for (let s = 0; s < 4; s++) {
      if (s === p.d) continue;
      const nx = p.x + DX[s], ny = p.y + DY[s];
      const n = pieces.get(key(nx, ny));
      if (n && n.x + DX[n.d] === p.x && n.y + DY[n.d] === p.y) { out.push(s); continue; }
      if (n && n.t === 'splitter' && [(n.d + 1) % 4, (n.d + 3) % 4].some((k) => n.x + DX[k] === p.x && n.y + DY[k] === p.y)) { out.push(s); continue; }
    }
    return out;
  }

  // Draw a sprite at a tile, rotated by quarter turns, optionally flipped top-to-bottom
  function sprite(ctx, name, x, y, cell, quarter = 0, flip = false, scale = 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((quarter * Math.PI) / 2);
    if (flip) ctx.scale(1, -1);
    const s = cell * scale;
    ctx.drawImage(img[name], -s / 2, -s / 2, s, s);
    ctx.restore();
  }

  // Does anything at the belt's front accept items? (belt, machine, delivery)
  function hasReceiver(p) {
    const nx = p.x + DX[p.d], ny = p.y + DY[p.d];
    return isDelivery(nx, ny) || pieces.has(key(nx, ny));
  }

  // Pick the right connection piece. Art convention: output RIGHT, back = LEFT,
  // side "B" = BOTTOM (d+1), side "T" = TOP (d+3).
  function drawBelt(ctx, p, cx, cy, cell) {
    const fs = feedSide(p);
    p.straight = !(fs === (p.d + 1) % 4 || fs === (p.d + 3) % 4);
    beltArt(ctx, p, cx, cy, cell, fs === (p.d + 2) % 4, fs === (p.d + 1) % 4, fs === (p.d + 3) % 4, true);
  }

  // Belt piece for a tile whose inputs are back / bottom side / top side
  function beltArt(ctx, p, cx, cy, cell, back, sB, sT, endcap) {
    if (!ok('belt')) { ctx.fillStyle = '#1d1d1f'; ctx.fillRect(cx - cell / 2, cy - cell * 0.2, cell, cell * 0.4); return; }
    const d = p.d;
    if (sB && sT) sprite(ctx, back ? 'fullmerge' : 'sidemerge', cx, cy, cell, d);
    else if (back && sB) sprite(ctx, 'tee', cx, cy, cell, d);
    else if (back && sT) sprite(ctx, 'tee', cx, cy, cell, d, true);
    else if (sB) sprite(ctx, 'corner', cx, cy, cell, (d + 3) % 4);
    else if (sT) sprite(ctx, 'corner', cx, cy, cell, (d + 1) % 4, true);
    else if (endcap && !hasReceiver(p) && ok('endcap')) sprite(ctx, 'endcap', cx, cy, cell, d);
    else sprite(ctx, 'belt', cx, cy, cell, d);
  }

  // Belt junction art for any set of arm sides (0 right, 1 down, 2 left, 3 up).
  // Base arms at rotation 0: belt {0,2}, corner {1,2}, tee {0,1,2}, fullmerge all four.
  function armsArt(ctx, arms, x, y, cell) {
    const has = (set, q) => set.every((a) => arms.has((a + q) % 4)) && set.length === arms.size;
    if (arms.size >= 4) return sprite(ctx, 'fullmerge', x, y, cell, 0);
    const bases = arms.size === 3 ? [['tee', [0, 1, 2]]] : [['belt', [0, 2]], ['corner', [1, 2]]];
    for (const [name, base] of bases) for (let q = 0; q < 4; q++) if (has(base, q)) return sprite(ctx, name, x, y, cell, q);
  }

  // Miner stand-in until ChatGPT's art lands: steel housing, drill head, output chute
  function drawMinerStandIn(ctx, x, y, cell, d, dep) {
    ctx.save(); ctx.translate(x, y); ctx.rotate((d * Math.PI) / 2);
    const h = cell * 0.74;
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = cell * 0.08;
    const g = ctx.createLinearGradient(-h / 2, -h / 2, h / 2, h / 2);
    g.addColorStop(0, '#9a6b45'); g.addColorStop(1, '#5a3c27');
    ctx.fillStyle = g; rr(ctx, -h / 2, -h / 2, h, h, cell * 0.08); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = '#2a2724'; rr(ctx, h * 0.3, -cell * 0.12, h * 0.26, cell * 0.24, 4); ctx.fill();
    ctx.fillStyle = '#7d7a76'; ctx.beginPath(); ctx.arc(-h * 0.06, 0, h * 0.27, 0, 7); ctx.fill();
    ctx.strokeStyle = '#3a3633'; ctx.lineWidth = cell * 0.03;
    for (let i = 0; i < 6; i++) { const a = (i * Math.PI) / 3; ctx.beginPath(); ctx.moveTo(-h * 0.06, 0); ctx.lineTo(-h * 0.06 + Math.cos(a) * h * 0.25, Math.sin(a) * h * 0.25); ctx.stroke(); }
    ctx.fillStyle = '#b87333'; ctx.beginPath(); ctx.arc(-h * 0.06, 0, h * 0.07, 0, 7); ctx.fill();
    ctx.restore();
    if (dep && ok(dep.item)) sprite(ctx, dep.item, x - cell * 0.28, y - cell * 0.28, cell, 0, false, 0.32);
  }

  // Merger hub, drawn in code until ChatGPT's art is in
  function drawHub(ctx, x, y, cell, d, kind = 'merger') {
    if (ok(kind + 'hub')) { sprite(ctx, kind + 'hub', x, y, cell, d); return; }
    const h = cell * 0.62, r = cell * 0.1;
    ctx.save();
    ctx.translate(x, y); ctx.rotate((d * Math.PI) / 2);
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = cell * 0.08; ctx.shadowOffsetY = cell * 0.03;
    const g = ctx.createLinearGradient(-h / 2, -h / 2, h / 2, h / 2);
    g.addColorStop(0, '#8a8580'); g.addColorStop(0.5, '#6a6560'); g.addColorStop(1, '#4b4743');
    ctx.fillStyle = g; rr(ctx, -h / 2, -h / 2, h, h, r); ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#2f2c29'; ctx.lineWidth = Math.max(1.5, cell * 0.02); ctx.stroke();
    ctx.fillStyle = '#3a3633'; rr(ctx, -h * 0.36, -h * 0.36, h * 0.72, h * 0.72, r * 0.6); ctx.fill();
    // copper rivets
    ctx.fillStyle = '#b87333';
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(a * h * 0.4, b * h * 0.4, cell * 0.028, 0, 7); ctx.fill(); }
    // flow arrow toward the output
    ctx.strokeStyle = '#f2a93b'; ctx.lineWidth = Math.max(2.5, cell * 0.045); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'splitter') {
      ctx.beginPath(); ctx.moveTo(-h * 0.22, 0); ctx.lineTo(h * 0.12, 0);
      ctx.moveTo(-h * 0.05, 0); ctx.lineTo(-h * 0.05, -h * 0.2); ctx.moveTo(-h * 0.05, 0); ctx.lineTo(-h * 0.05, h * 0.2);
      ctx.moveTo(h * 0.02, -h * 0.08); ctx.lineTo(h * 0.12, 0); ctx.lineTo(h * 0.02, h * 0.08); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-h * 0.18, -h * 0.2); ctx.lineTo(h * 0.08, 0); ctx.lineTo(-h * 0.18, h * 0.2); ctx.stroke();
    }
    // amber light
    ctx.fillStyle = '#ffd27a'; ctx.shadowColor = '#f2a93b'; ctx.shadowBlur = cell * 0.12;
    ctx.beginPath(); ctx.arc(h * 0.22, 0, cell * 0.035, 0, 7); ctx.fill();
    ctx.restore();
  }

  function draw() {
    if (!level || !els.canvas) return;
    const c = els.canvas, ctx = els.ctx;
    const dpr = window.devicePixelRatio || 1;
    const { w, h, cell, ox, oy } = layout();
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingQuality = 'high';
    ctx.clearRect(0, 0, w, h);
    const frac = running ? Math.min(1, acc / TICK_MS) : 1;
    const cx = (x) => ox + x * cell + cell / 2, cy = (y) => oy + y * cell + cell / 2;
    const bw = cell * level.w, bh = cell * level.h;
    // only draw what is on screen (the world is big)
    const x0 = Math.floor(-ox / cell) - 1, x1 = Math.ceil((w - ox) / cell) + 1, y0 = Math.floor(-oy / cell) - 1, y1 = Math.ceil((h - oy) / cell) + 1;
    const vis = (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    const seen = (x, y) => vis(x, y) && isRevealed(x, y);
    const vp = [...pieces.values()].filter((p) => vis(p.x, p.y));

    // Frame and floor
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = cell * 0.4;
    ctx.fillStyle = '#2b2a28';
    rr(ctx, ox - cell * 0.16, oy - cell * 0.16, bw + cell * 0.32, bh + cell * 0.32, cell * 0.16); ctx.fill();
    ctx.restore();
    ctx.save();
    ctx.beginPath(); ctx.rect(ox, oy, bw, bh); ctx.clip();
    if (floorImg.complete && floorImg.naturalWidth) {
      const pat = ctx.createPattern(floorImg, 'repeat');
      pat.setTransform(new DOMMatrix().translate(ox, oy).scale((cell * 4) / floorImg.naturalWidth));
      ctx.fillStyle = pat;
    } else ctx.fillStyle = '#5a5249';
    ctx.fillRect(ox, oy, bw, bh);
    const g = ctx.createRadialGradient(ox + bw / 2, oy + bh / 2, Math.min(bw, bh) * 0.2, ox + bw / 2, oy + bh / 2, Math.max(bw, bh) * 0.75);
    g.addColorStop(0, 'rgba(255,220,170,0.05)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(ox, oy, bw, bh);
    if (!running) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 1; ctx.beginPath();
      for (let x = 1; x < level.w; x++) { ctx.moveTo(ox + x * cell + 0.5, oy); ctx.lineTo(ox + x * cell + 0.5, oy + bh); }
      for (let y = 1; y < level.h; y++) { ctx.moveTo(ox, oy + y * cell + 0.5); ctx.lineTo(ox + bw, oy + y * cell + 0.5); }
      ctx.stroke();
    }
    ctx.restore();

    // Ore deposits in the ground, with pips for how rich they are
    for (const dep of level.deposits) {
      if (!seen(dep.x, dep.y)) continue;
      const x = cx(dep.x), y = cy(dep.y);
      const art = 'deposit-' + dep.item;
      if (ok(art)) sprite(ctx, art, x, y, cell);
      else {
        ctx.fillStyle = 'rgba(30,26,22,0.55)'; ctx.beginPath(); ctx.ellipse(x, y, cell * 0.44, cell * 0.38, 0, 0, 7); ctx.fill();
        if (ok(dep.item)) for (const [ox, oy, sc] of [[-0.2, -0.12, 0.42], [0.16, -0.16, 0.36], [0.02, 0.14, 0.46], [-0.24, 0.16, 0.3], [0.24, 0.12, 0.32]]) sprite(ctx, dep.item, x + ox * cell, y + oy * cell, cell, 0, false, sc);
      }
      const pips = dep.every <= 3 ? 3 : dep.every <= 4 ? 2 : 1;
      for (let i = 0; i < pips; i++) {
        ctx.fillStyle = '#f2a93b'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(x + (i - (pips - 1) / 2) * cell * 0.13, y + cell * 0.4, cell * 0.045, 0, 7); ctx.fill(); ctx.stroke();
      }
    }

    // Supply drops: crashed crates with a pulsing beacon
    if (world()) {
      const pulse = 0.5 + 0.5 * Math.sin(performance.now() / 300);
      for (const [k, i] of dropMap) {
        const d = level.drops[i];
        if (!seen(d.x, d.y)) continue;
        const x = cx(d.x), y = cy(d.y);
        if (ok('supplydrop')) sprite(ctx, 'supplydrop', x, y, cell, 0, false, 1.2);
        else if (ok('crates')) sprite(ctx, 'crates', x, y, cell, 0, false, 0.85);
        ctx.strokeStyle = `rgba(242,169,59,${0.3 + pulse * 0.45})`; ctx.lineWidth = Math.max(2, cell * 0.05);
        ctx.beginPath(); ctx.arc(x, y, cell * (0.68 + pulse * 0.08), 0, 7); ctx.stroke();
      }
      // landing site marker until the HUB is down
      if (!level.delivery) {
        const x = cx(level.landing.x), y = cy(level.landing.y);
        ctx.setLineDash([cell * 0.12, cell * 0.1]);
        ctx.strokeStyle = `rgba(242,169,59,${0.5 + pulse * 0.4})`; ctx.lineWidth = Math.max(2, cell * 0.05);
        ctx.beginPath(); ctx.arc(x, y, cell * 1.4, 0, 7); ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Walls: pillars and crate stacks
    level.walls.forEach(([x, y], i) => {
      if (!seen(x, y)) return;
      const n = (x * 7 + y * 3) % 3 === 0 ? 'crates' : 'pillar';
      if (ok(n)) sprite(ctx, n, cx(x), cy(y), cell);
      else { ctx.fillStyle = '#3c4047'; rr(ctx, cx(x) - cell * 0.4, cy(y) - cell * 0.4, cell * 0.8, cell * 0.8, 6); ctx.fill(); }
    });

    // Belts first, machines on top
    for (const p of vp) if (p.t === 'belt') drawBelt(ctx, p, cx(p.x), cy(p.y), cell);

    // Miners sit on their deposits
    for (const p of vp) {
      if (p.t !== 'miner') continue;
      const dep = depositAt(p.x, p.y);
      if (ok('miner')) {
        sprite(ctx, 'miner', cx(p.x), cy(p.y), cell, p.d);
        // small badge for what it digs, so coal and ore Miners read apart
        if (dep && ok(dep.item)) {
          const bx = cx(p.x) - cell * 0.3, by = cy(p.y) - cell * 0.3;
          ctx.fillStyle = 'rgba(60,64,72,0.92)'; ctx.beginPath(); ctx.arc(bx, by, cell * 0.15, 0, 7); ctx.fill();
          ctx.strokeStyle = '#f2a93b'; ctx.lineWidth = Math.max(1.5, cell * 0.022); ctx.stroke();
          sprite(ctx, dep.item, bx, by, cell, 0, false, 0.46);
        }
      } else drawMinerStandIn(ctx, cx(p.x), cy(p.y), cell, p.d, dep);
    }
    const wrong = sim && sim.tick - sim.wrongAt < 4;
    // the HUB is drawn a little larger than a tile so its ports meet the belts and it reads as the base
    if (level.delivery) {
      if (ok('hub')) sprite(ctx, 'hub', cx(level.delivery.x), cy(level.delivery.y), cell, 0, false, 1.18);
      else if (ok('delivery')) sprite(ctx, 'delivery', cx(level.delivery.x), cy(level.delivery.y), cell);
    }
    // badge showing what this drop-off wants
    const want = level.open ? null : orderOf(level)[0].item;
    if (want && want !== 'ingot' && ok(want)) {
      const bx = cx(level.delivery.x) + cell * 0.28, by = cy(level.delivery.y) - cell * 0.28;
      ctx.fillStyle = 'rgba(16,18,24,0.85)'; ctx.beginPath(); ctx.arc(bx, by, cell * 0.2, 0, 7); ctx.fill();
      ctx.strokeStyle = '#f2a93b'; ctx.lineWidth = Math.max(1.5, cell * 0.025); ctx.stroke();
      sprite(ctx, want, bx, by, cell, 0, false, 0.55);
    }
    if (wrong && level.delivery) { ctx.fillStyle = 'rgba(224,95,95,0.45)'; rr(ctx, ox + level.delivery.x * cell + 4, oy + level.delivery.y * cell + 4, cell - 8, cell - 8, 10); ctx.fill(); }

    for (const p of vp) {
      if (p.t !== 'splitter') continue;
      const has = (side) => { const nx = p.x + DX[side], ny = p.y + DY[side]; return isDelivery(nx, ny) || pieces.has(key(nx, ny)); };
      // belts underneath: the back plus every connected output, then the hub on top
      const arms = new Set([(p.d + 2) % 4]);
      [p.d, (p.d + 1) % 4, (p.d + 3) % 4].forEach((k) => has(k) && arms.add(k));
      if (arms.size === 1) arms.add(p.d);
      if (ok('belt')) armsArt(ctx, arms, cx(p.x), cy(p.y), cell);
      drawHub(ctx, cx(p.x), cy(p.y), cell, p.d, 'splitter');
      if (p.hold && ok(p.hold.type)) sprite(ctx, p.hold.type, cx(p.x), cy(p.y), cell, p.d, false, 0.8);
    }
    for (const p of vp) {
      const m = MACHINES[p.t];
      if (!m) continue;
      const art = m.sprite || p.t;
      if (ok(art)) sprite(ctx, art, cx(p.x), cy(p.y), cell, p.d);
      // progress strip
      const sx = ox + p.x * cell + cell * 0.2, sy = oy + p.y * cell + cell * 0.86;
      ctx.fillStyle = 'rgba(10,12,18,0.7)'; rr(ctx, sx, sy, cell * 0.6, cell * 0.07, cell * 0.035); ctx.fill();
      if (p.prog) { ctx.fillStyle = '#f2a93b'; rr(ctx, sx, sy, cell * 0.6 * (p.prog / m.time), cell * 0.07, cell * 0.035); ctx.fill(); }
      else if (p.out) { ctx.fillStyle = '#8fd6a4'; rr(ctx, sx, sy, cell * 0.6, cell * 0.07, cell * 0.035); ctx.fill(); }
      // starved for 3 seconds or more: a pulsing badge of the missing ingredient
      if (m.in && p.wait > 12) {
        const miss = Object.entries(m.in).find(([k, n]) => ((p.buf && p.buf[k]) || 0) < n)?.[0];
        if (miss && ok(miss)) {
          const bx = cx(p.x) + cell * 0.3, by = cy(p.y) - cell * 0.32, pulse = 0.5 + 0.5 * Math.sin(performance.now() / 260);
          ctx.fillStyle = 'rgba(28,26,24,0.94)'; ctx.beginPath(); ctx.arc(bx, by, cell * 0.17, 0, 7); ctx.fill();
          ctx.strokeStyle = `rgba(242,${120 + pulse * 60},59,${0.6 + pulse * 0.4})`; ctx.lineWidth = Math.max(1.5, cell * 0.028); ctx.stroke();
          sprite(ctx, miss, bx, by, cell, 0, false, 0.55);
        }
      }
    }

    // Mergers
    for (const p of vp) {
      if (p.t !== 'merger') continue;
      // belts underneath so every feeding line visibly plugs in
      const ins = new Set(inputsOf(p));
      beltArt(ctx, p, cx(p.x), cy(p.y), cell, ins.has((p.d + 2) % 4) || ins.size === 0, ins.has((p.d + 1) % 4), ins.has((p.d + 3) % 4), false);
      drawHub(ctx, cx(p.x), cy(p.y), cell, p.d);
      if (p.hold && ok(p.hold.type)) sprite(ctx, p.hold.type, cx(p.x), cy(p.y), cell, p.d, false, 0.8);
    }

    // Belts where two lines crash together: they need a Merger
    for (const p of vp) {
      if (p.t !== 'belt' || inputsOf(p).length < 2) continue;
      const wx = cx(p.x), wy = cy(p.y) - cell * 0.3;
      ctx.fillStyle = '#e05f5f'; ctx.beginPath(); ctx.arc(wx, wy, cell * 0.13, 0, 7); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = `800 ${Math.round(cell * 0.2)}px system-ui`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('!', wx, wy + 1);
    }

    // Direction hints while building
    if (!running) {
      ctx.strokeStyle = 'rgba(242,169,59,0.55)'; ctx.lineWidth = Math.max(2, cell * 0.04); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (const p of vp) {
        if (p.t !== 'belt' || !p.straight) continue;   // corners curve, so a straight arrow would mislead
        ctx.save(); ctx.translate(cx(p.x), cy(p.y)); ctx.rotate((p.d * Math.PI) / 2);
        ctx.beginPath(); ctx.moveTo(-cell * 0.05, -cell * 0.08); ctx.lineTo(cell * 0.05, 0); ctx.lineTo(-cell * 0.05, cell * 0.08); ctx.stroke();
        ctx.restore();
      }
    }

    // Items riding the belts
    for (const p of vp) {
      if (p.t !== 'belt' || !p.item) continue;
      const fx = p.item.px ?? p.x, fy = p.item.py ?? p.y;
      const ix = fx + (p.x - fx) * frac, iy = fy + (p.y - fy) * frac;
      const n = p.item.type;
      if (ok(n)) sprite(ctx, n, cx(ix), cy(iy), cell, p.d, false, 1.05);
      else { ctx.fillStyle = ITEMS[n]?.color || '#f2a93b'; ctx.beginPath(); ctx.arc(cx(ix), cy(iy), cell * 0.12, 0, 7); ctx.fill(); }
    }

    // Fog over the parts of the world you have not reached
    if (world() && fog) {
      if (fogDirty) rebuildFog();
      ctx.save();
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(fogCanvas, ox, oy, bw, bh);
      ctx.restore();
    }

    // Drag preview
    if (drag && drag.path) {
      ctx.fillStyle = 'rgba(242,169,59,0.25)';
      for (const q of drag.path) { rr(ctx, ox + q.x * cell + 3, oy + q.y * cell + 3, cell - 6, cell - 6, 8); ctx.fill(); }
      ctx.strokeStyle = 'rgba(242,169,59,0.9)'; ctx.lineWidth = Math.max(3, cell * 0.06);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      drag.path.forEach((q, i) => (i ? ctx.lineTo(cx(q.x), cy(q.y)) : ctx.moveTo(cx(q.x), cy(q.y))));
      ctx.stroke();
    }
  }

  // ---------- Loop ----------
  function loop(now) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(now - lastT, 250);
    lastT = now;
    if (!active) return;
    save.playedMs += dt;
    if (running && level) {
      acc += dt * speed;
      let steps = 0;
      while (acc >= TICK_MS && steps++ < 16) { acc -= TICK_MS; step(); }
      updateMeter();
    }
    if (level) draw();
  }

  const onResize = () => draw();

  return {
    start(saved) {
      if (saved) save = { ...save, ...saved };
      // v2: levels now start on bare ground with ore deposits, so old builds no longer fit
      if (!save.v2) { save.layouts = {}; save.v2 = true; }
      // the first Open Factory test runs do not fit the new world; start them over
      if (save.open && save.open.v === 2) {
        // v2 worlds had a fixed HUB in the middle; keep it there, rocks are gone, supply drops appear
        const g = generateWorld(save.open.settings, save.open.seed);
        save.open.hub = { ...g.landing }; save.open.collected = []; save.open.welcomed = true; save.open.v = WORLD_VERSION;
      }
      // v3 worlds: coal deposits appear out in the dark, everything else stays as it was
      // v4 worlds: copper deposits appear the same way; milestone 6 is now Wired up, then Heavy industry
      if (save.open && (save.open.v === 3 || save.open.v === 4)) save.open.v = WORLD_VERSION;
      if (save.open && save.open.v !== WORLD_VERSION) { save.open = null; save.layouts.open = []; if (save.current === 'open') save.current = null; }
      window.addEventListener('resize', onResize);
      window.addEventListener('keydown', onKey);
      // Pocket Factory opens straight into your world; challenges are a side mode
      if (save.current && save.current !== 'open' && allLevels.some((l) => l.id === save.current)) openLevel(save.current);
      else if (save.open) openLevel('open');
      else showOpenSetup();
      lastT = performance.now();
      raf = requestAnimationFrame(loop);
    },
    pause() { active = false; },
    resume() { active = true; lastT = performance.now(); },
    getState() { snapshotWorld(); return save; },
    getSummary() { return save.open ? `Milestone ${Math.min(save.open.phase + 1, PHASES.length)} of ${PHASES.length}${save.open.phase < PHASES.length ? ': ' + PHASES[save.open.phase].name : ' · done'}` : 'Start your world'; },
    destroy() {
      snapshotWorld();
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      link.remove();
      root.innerHTML = '';
    }
  };
}
