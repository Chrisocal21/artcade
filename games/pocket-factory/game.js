// Pocket Factory: factory building as a puzzle.
// Follows the Artcade game contract: start(state) pause() resume() getState() getSummary() destroy()
import { chapters, allLevels, ITEMS, MACHINES } from './levels.js';

const TICK_MS = 250;            // 4 ticks per second
const WINDOW = 60;              // rate window: 60 ticks = 15 seconds
const HOLD = 32;                // goal must hold 8 seconds to clear
const DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

const svg = (b, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${b}</svg>`;
const IC = {
  back: svg('<path d="M15 5l-7 7 7 7"/>'),
  belt: svg('<rect x="3" y="8" width="18" height="8" rx="3"/><path d="M8 10l2 2-2 2M13 10l2 2-2 2"/>'),
  smelter: svg('<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M9 6V3M15 6V3"/><path d="M8 14h8"/>'),
  erase: svg('<path d="M4 15l8-8 7 7-5 5H8z"/><path d="M14 20h6"/>'),
  run: svg('<path d="M7 5l12 7-12 7z"/>'),
  stop: svg('<rect x="6" y="6" width="12" height="12" rx="2"/>'),
  clear: svg('<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', 20),
  star: (on, s = 22) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z" fill="${on ? '#f2a93b' : 'none'}" stroke="${on ? '#f2a93b' : '#5b6478'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`
};
const stars = (n, s) => [0, 1, 2].map((i) => IC.star(i < n, s)).join('');

export default function createGame({ root, buzz = () => {} }) {
  let save = { progress: {}, layouts: {}, current: null, playedMs: 0 };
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

  // Per-game stylesheet
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./style.css', import.meta.url).href;
  document.head.appendChild(link);

  const key = (x, y) => `${x},${y}`;
  const isWall = (x, y) => level.walls.some(([wx, wy]) => wx === x && wy === y);
  const sourceAt = (x, y) => level.sources.find((s) => s.x === x && s.y === y);
  const isDelivery = (x, y) => level.delivery.x === x && level.delivery.y === y;
  const inside = (x, y) => x >= 0 && y >= 0 && x < level.w && y < level.h;
  const fixed = (x, y) => !inside(x, y) || isWall(x, y) || sourceAt(x, y) || isDelivery(x, y);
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
            <div class="pf-h1">Choose a level</div>
          </div>
          <div class="pf-total">${IC.star(true, 20)}<span>${totalStars()} of ${allLevels.length * 3}</span></div>
        </div>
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
  }

  // ---------- Play screen ----------
  function openLevel(id) {
    running = false;
    sim = null;
    level = allLevels.find((l) => l.id === id);
    save.current = id;
    pieces = new Map();
    (save.layouts[id] || []).forEach((p) => pieces.set(key(p.x, p.y), { ...p }));
    tool = level.tools[0];
    resultShown = (save.progress[id]?.stars || 0) > 0;

    root.innerHTML = `
      <div class="pf pf-play">
        <div class="pf-top">
          <button class="pf-back" data-act="levels">${IC.back}<span>Levels</span></button>
          <div class="pf-title">
            <div class="eyebrow">Level ${level.id}</div>
            <div class="pf-h1">${level.name}</div>
          </div>
          <div class="pf-meter">
            <div class="pf-meter-top"><span id="pf-rate">Not running</span><span class="muted">Goal ${level.goal}/min</span></div>
            <div class="pf-bar"><div class="pf-bar-fill" id="pf-fill"></div><div class="pf-bar-goal" style="left:${Math.min(100, (level.goal / level.star3) * 100 * 0.8)}%"></div></div>
          </div>
          <div class="pf-stars" id="pf-stars">${stars(save.progress[id]?.stars || 0)}</div>
        </div>
        <div class="pf-hint">${level.hint}</div>
        <div class="pf-stage"><canvas class="pf-canvas" id="pf-canvas"></canvas></div>
        <div class="pf-bottom">
          <div class="pf-tools">
            ${level.tools.map((t) => `<button class="pf-tool" data-tool="${t}">${IC[t]}<span>${t === 'belt' ? 'Belt' : t === 'erase' ? 'Erase' : MACHINES[t].name}</span></button>`).join('')}
          </div>
          <div class="pf-count" id="pf-count"></div>
          <button class="pf-btn" data-act="clear">${IC.clear}<span>Clear</span></button>
          <button class="pf-btn primary" data-act="run" id="pf-run">${IC.run}<span>Run</span></button>
        </div>
        <div class="pf-result" id="pf-result" hidden></div>
      </div>`;

    els = {
      canvas: root.querySelector('#pf-canvas'),
      rate: root.querySelector('#pf-rate'),
      fill: root.querySelector('#pf-fill'),
      stars: root.querySelector('#pf-stars'),
      count: root.querySelector('#pf-count'),
      run: root.querySelector('#pf-run'),
      result: root.querySelector('#pf-result')
    };
    els.ctx = els.canvas.getContext('2d');

    root.querySelector('.pf-play').addEventListener('click', (e) => {
      const act = e.target.closest('[data-act]')?.dataset.act;
      const t = e.target.closest('[data-tool]')?.dataset.tool;
      if (t) { tool = t; buzz(); refreshTools(); }
      if (act === 'levels') { buzz(); showLevels(); }
      if (act === 'run') { buzz(); running ? stopSim() : startSim(); }
      if (act === 'clear') { buzz(); stopSim(); pieces.clear(); persistLayout(); draw(); }
      if (act === 'next') { buzz(); const i = allLevels.indexOf(level); allLevels[i + 1] ? openLevel(allLevels[i + 1].id) : showLevels(); }
      if (act === 'keep') { buzz(); els.result.hidden = true; }
    });

    const c = els.canvas;
    c.addEventListener('pointerdown', onDown);
    c.addEventListener('pointermove', onMove);
    c.addEventListener('pointerup', onUp);
    c.addEventListener('pointercancel', onUp);

    refreshTools();
    updateCount();
    updateMeter();
    requestAnimationFrame(draw);
  }

  function refreshTools() {
    root.querySelectorAll('.pf-tool').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
  }

  function updateCount() {
    if (!els.count) return;
    const n = pieces.size;
    els.count.innerHTML = `<b class="${n <= level.par ? 'ok' : ''}">${n}</b><span> pieces · par ${level.par}</span>`;
  }

  function persistLayout() {
    save.layouts[level.id] = [...pieces.values()].map(({ t, x, y, d }) => ({ t, x, y, d }));
    updateCount();
  }

  // ---------- Geometry ----------
  function layout() {
    const c = els.canvas;
    const w = c.clientWidth, h = c.clientHeight;
    const cell = Math.floor(Math.min(w / level.w, h / level.h));
    return { w, h, cell, ox: Math.floor((w - cell * level.w) / 2), oy: Math.floor((h - cell * level.h) / 2) };
  }
  function cellAt(e) {
    const r = els.canvas.getBoundingClientRect();
    const { cell, ox, oy } = layout();
    return { x: Math.floor((e.clientX - r.left - ox) / cell), y: Math.floor((e.clientY - r.top - oy) / cell) };
  }

  // ---------- Editing ----------
  function edited() {
    if (running) stopSim();
    persistLayout();
  }

  function onDown(e) {
    e.preventDefault();
    els.canvas.setPointerCapture(e.pointerId);
    const p = cellAt(e);
    if (!inside(p.x, p.y)) return;
    if (tool === 'erase') { drag = { erase: true }; erase(p); return; }
    if (MACHINES[tool]) { placeMachine(p); return; }
    drag = { path: [p] };
    draw();
  }

  function onMove(e) {
    if (!drag) return;
    const p = cellAt(e);
    if (drag.erase) { if (inside(p.x, p.y)) erase(p); return; }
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

  function onUp() {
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
      else if (!fixed(x, y)) pieces.set(k, { t: 'belt', x, y, d: 0 });
      buzz(8);
      edited(); draw();
      return;
    }
    for (let i = 0; i < path.length; i++) {
      const { x, y } = path[i];
      const next = path[i + 1], prev = path[i - 1];
      let dir;
      if (next) dir = DX.findIndex((v, j) => v === next.x - x && DY[j] === next.y - y);
      else dir = DX.findIndex((v, j) => v === x - prev.x && DY[j] === y - prev.y);
      if (fixed(x, y)) continue;
      const cur = pieces.get(key(x, y));
      if (cur && cur.t !== 'belt') { cur.d = dir; continue; }   // drag through a machine sets its output side
      if (cur && !next) continue;                                // ending on a belt joins that line, keeps its direction
      pieces.set(key(x, y), { t: 'belt', x, y, d: dir });
    }
    buzz(10);
    edited(); draw();
  }

  function placeMachine(p) {
    if (fixed(p.x, p.y)) return;
    const k = key(p.x, p.y);
    const cur = pieces.get(k);
    if (cur && cur.t === tool) cur.d = (cur.d + 1) % 4;
    else pieces.set(k, { t: tool, x: p.x, y: p.y, d: cur ? cur.d : 0 });
    buzz(10);
    edited(); draw();
  }

  function erase(p) {
    if (pieces.delete(key(p.x, p.y))) { buzz(6); edited(); draw(); }
  }

  // ---------- Simulation ----------
  function resetSim() {
    for (const p of pieces.values()) { delete p.item; p.buf = 0; p.prog = 0; p.out = null; }
    sim = { tick: 0, deliveries: [], hold: 0, best: 0, wrongAt: -99 };
  }

  function startSim() {
    resetSim();
    running = true;
    els.run.innerHTML = `${IC.stop}<span>Stop</span>`;
    els.run.classList.remove('primary');
    lastT = performance.now(); acc = 0;
  }

  function stopSim() {
    running = false;
    if (sim) resetSim();
    if (els.run) { els.run.innerHTML = `${IC.run}<span>Run</span>`; els.run.classList.add('primary'); }
    updateMeter();
  }

  function deliver(type) {
    if (type === level.delivery.item) sim.deliveries.push(sim.tick);
    else sim.wrongAt = sim.tick;
  }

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
          if (!t.item) { t.item = b.item; t.item.px = b.x; t.item.py = b.y; moved.add(t.item); b.item = null; changed = true; }
        } else {
          const m = MACHINES[t.t];
          if (b.item.type === m.input && t.buf < m.need * 2) { t.buf++; moved.add(b.item); b.item = null; changed = true; }
        }
      }
    }

    // 2. Machines push output and work
    for (const p of pieces.values()) {
      const m = MACHINES[p.t];
      if (!m) continue;
      if (p.out) {
        const fx = p.x + DX[p.d], fy = p.y + DY[p.d];
        if (isDelivery(fx, fy)) { deliver(p.out); p.out = null; }
        else {
          const f = pieces.get(key(fx, fy));
          const pointsBack = f && f.t === 'belt' && f.x + DX[f.d] === p.x && f.y + DY[f.d] === p.y;
          if (f && f.t === 'belt' && !f.item && !pointsBack) { f.item = { type: p.out, px: p.x, py: p.y }; p.out = null; }
        }
      }
      if (!p.out) {
        if (p.prog === 0 && p.buf >= m.need) { p.buf -= m.need; p.prog = 1; }
        else if (p.prog > 0) p.prog++;
        if (p.prog >= m.time) { p.out = m.output; p.prog = 0; }
      }
    }

    // 3. Sources emit
    for (const src of level.sources) {
      if (s.tick % src.every !== 0) continue;
      for (let d = 0; d < 4; d++) {
        const x = src.x + DX[d], y = src.y + DY[d];
        const p = pieces.get(key(x, y));
        if (!p) continue;
        if (p.t === 'belt') {
          const intoSource = p.x + DX[p.d] === src.x && p.y + DY[p.d] === src.y;
          if (!intoSource && !p.item) { p.item = { type: src.item, px: src.x, py: src.y }; break; }
        } else {
          const m = MACHINES[p.t];
          if (src.item === m.input && p.buf < m.need * 2) { p.buf++; break; }
        }
      }
    }

    // 4. Rate and goal
    while (s.deliveries.length && s.deliveries[0] <= s.tick - WINDOW) s.deliveries.shift();
    if (s.tick >= WINDOW) {
      const rate = currentRate();
      s.best = Math.max(s.best, rate);
      s.hold = rate >= level.goal ? s.hold + 1 : 0;
      if (s.hold >= HOLD) award();
    }
  }

  function currentRate() {
    if (!sim || sim.tick < WINDOW) return null;
    return Math.round(sim.deliveries.length * (240 / WINDOW));
  }

  function award() {
    const n = 1 + (pieces.size <= level.par ? 1 : 0) + (sim.best >= level.star3 ? 1 : 0);
    const prev = save.progress[level.id]?.stars || 0;
    if (n > prev) {
      save.progress[level.id] = { stars: n };
      els.stars.innerHTML = stars(n);
    }
    if (!resultShown || n > prev) {
      resultShown = true;
      showResult(n);
    }
  }

  function showResult(n) {
    const hasNext = !!allLevels[allLevels.indexOf(level) + 1];
    els.result.innerHTML = `
      <div class="pf-result-card">
        <div class="eyebrow">Level ${level.id} cleared</div>
        <div class="pf-result-stars">${stars(n, 44)}</div>
        <ul class="pf-checks">
          <li class="on">${IC.star(true, 18)}<span>Hit ${level.goal} per minute</span></li>
          <li class="${pieces.size <= level.par ? 'on' : ''}">${IC.star(pieces.size <= level.par, 18)}<span>Use ${level.par} pieces or fewer (you used ${pieces.size})</span></li>
          <li class="${sim.best >= level.star3 ? 'on' : ''}">${IC.star(sim.best >= level.star3, 18)}<span>Reach ${level.star3} per minute (best ${sim.best})</span></li>
        </ul>
        <div class="pf-result-btns">
          <button class="pf-btn" data-act="keep">Keep tuning</button>
          <button class="pf-btn primary" data-act="next">${hasNext ? 'Next level' : 'All levels'}</button>
        </div>
      </div>`;
    els.result.hidden = false;
    buzz(30);
  }

  function updateMeter() {
    if (!els.rate) return;
    const rate = currentRate();
    if (!running) els.rate.textContent = 'Not running';
    else if (rate === null) els.rate.textContent = 'Measuring...';
    else els.rate.innerHTML = `<b>${rate}</b>/min`;
    const pct = rate ? Math.min(100, (rate / level.star3) * 80) : 0;
    els.fill.style.width = `${pct}%`;
    els.fill.classList.toggle('ok', rate !== null && rate >= level.goal);
  }

  // ---------- Drawing ----------
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }

  function drawItem(ctx, type, cx, cy, size) {
    ctx.fillStyle = ITEMS[type].color;
    if (type === 'ore') { ctx.beginPath(); ctx.arc(cx, cy, size * 0.5, 0, Math.PI * 2); ctx.fill(); }
    else { rr(ctx, cx - size * 0.6, cy - size * 0.38, size * 1.2, size * 0.76, size * 0.18); ctx.fill(); }
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  function draw() {
    if (!level || !els.canvas) return;
    const c = els.canvas, ctx = els.ctx;
    const dpr = window.devicePixelRatio || 1;
    const { w, h, cell, ox, oy } = layout();
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const frac = running ? Math.min(1, acc / TICK_MS) : 1;
    const cx = (x) => ox + x * cell + cell / 2, cy = (y) => oy + y * cell + cell / 2;
    const pad = Math.max(2, cell * 0.06);

    // Floor
    for (let y = 0; y < level.h; y++) for (let x = 0; x < level.w; x++) {
      ctx.fillStyle = (x + y) % 2 ? '#1b2130' : '#1e2535';
      ctx.fillRect(ox + x * cell, oy + y * cell, cell, cell);
    }

    // Walls
    for (const [x, y] of level.walls) {
      ctx.fillStyle = '#0d1018';
      rr(ctx, ox + x * cell + pad, oy + y * cell + pad, cell - pad * 2, cell - pad * 2, 8); ctx.fill();
      ctx.strokeStyle = '#2a3143'; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = -1; i < 3; i++) { ctx.moveTo(ox + x * cell + i * cell / 3, oy + y * cell + cell); ctx.lineTo(ox + x * cell + (i + 1) * cell / 3 + cell / 3, oy + y * cell); }
      ctx.save(); rr(ctx, ox + x * cell + pad, oy + y * cell + pad, cell - pad * 2, cell - pad * 2, 8); ctx.clip(); ctx.stroke(); ctx.restore();
    }

    // Belts
    const t = performance.now() / 1000;
    for (const p of pieces.values()) {
      if (p.t !== 'belt') continue;
      const x = ox + p.x * cell, y = oy + p.y * cell;
      ctx.fillStyle = '#0f131c';
      rr(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.18); ctx.fill();
      ctx.save();
      ctx.translate(cx(p.x), cy(p.y));
      ctx.rotate((p.d * Math.PI) / 2);
      ctx.beginPath(); ctx.rect(-cell / 2 + pad, -cell / 2 + pad, cell - pad * 2, cell - pad * 2); ctx.clip();
      ctx.strokeStyle = running ? 'rgba(242,169,59,0.55)' : 'rgba(242,169,59,0.35)';
      ctx.lineWidth = Math.max(2, cell * 0.07); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      const shift = running ? ((t * 4) % 1) * (cell / 2) : 0;
      for (let i = -2; i < 2; i++) {
        const sx = i * (cell / 2) + shift;
        ctx.beginPath(); ctx.moveTo(sx - cell * 0.08, -cell * 0.16); ctx.lineTo(sx + cell * 0.08, 0); ctx.lineTo(sx - cell * 0.08, cell * 0.16); ctx.stroke();
      }
      ctx.restore();
    }

    // Machines
    for (const p of pieces.values()) {
      const m = MACHINES[p.t];
      if (!m) continue;
      const x = ox + p.x * cell, y = oy + p.y * cell;
      ctx.fillStyle = '#5fb3a1';
      rr(ctx, x + pad, y + pad, cell - pad * 2, cell - pad * 2, cell * 0.2); ctx.fill();
      // output side marker
      ctx.save(); ctx.translate(cx(p.x), cy(p.y)); ctx.rotate((p.d * Math.PI) / 2);
      ctx.fillStyle = '#12161f';
      ctx.beginPath(); ctx.moveTo(cell * 0.26, -cell * 0.14); ctx.lineTo(cell * 0.42, 0); ctx.lineTo(cell * 0.26, cell * 0.14); ctx.fill();
      ctx.restore();
      // window + progress
      ctx.fillStyle = '#12161f';
      rr(ctx, x + cell * 0.2, y + cell * 0.22, cell * 0.44, cell * 0.2, 4); ctx.fill();
      if (p.prog) { ctx.fillStyle = '#f2a93b'; rr(ctx, x + cell * 0.2, y + cell * 0.22, cell * 0.44 * (p.prog / m.time), cell * 0.2, 4); ctx.fill(); }
      // buffer dots
      for (let i = 0; i < m.need * 2; i++) {
        ctx.fillStyle = i < (p.buf || 0) ? ITEMS[m.input].color : 'rgba(18,22,31,0.5)';
        ctx.beginPath(); ctx.arc(x + cell * (0.28 + i * 0.16), y + cell * 0.66, cell * 0.055, 0, Math.PI * 2); ctx.fill();
      }
      if (p.out) drawItem(ctx, p.out, x + cell * 0.66, y + cell * 0.66, cell * 0.12);
    }

    // Sources and delivery
    const tile = (x, y, color, label, item) => {
      rr(ctx, ox + x * cell + pad, oy + y * cell + pad, cell - pad * 2, cell - pad * 2, cell * 0.2);
      ctx.fillStyle = color; ctx.fill();
      ctx.fillStyle = '#12161f';
      ctx.font = `800 ${Math.round(cell * 0.2)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, cx(x), oy + y * cell + cell * 0.34);
      drawItem(ctx, item, cx(x), oy + y * cell + cell * 0.66, cell * 0.13);
    };
    for (const s of level.sources) tile(s.x, s.y, '#7c9cf0', 'IN', s.item);
    const wrong = sim && sim.tick - sim.wrongAt < 4;
    tile(level.delivery.x, level.delivery.y, wrong ? '#e05f5f' : '#f2a93b', 'OUT', level.delivery.item);

    // Items on belts
    for (const p of pieces.values()) {
      if (p.t !== 'belt' || !p.item) continue;
      const fx = p.item.px ?? p.x, fy = p.item.py ?? p.y;
      const ix = fx + (p.x - fx) * frac, iy = fy + (p.y - fy) * frac;
      drawItem(ctx, p.item.type, cx(ix), cy(iy), cell * 0.17);
    }

    // Drag preview
    if (drag && drag.path) {
      ctx.strokeStyle = 'rgba(242,169,59,0.9)'; ctx.lineWidth = Math.max(3, cell * 0.08);
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      drag.path.forEach((p, i) => (i ? ctx.lineTo(cx(p.x), cy(p.y)) : ctx.moveTo(cx(p.x), cy(p.y))));
      ctx.stroke();
      const lp = drag.path[drag.path.length - 1];
      ctx.fillStyle = 'rgba(242,169,59,0.9)'; ctx.beginPath(); ctx.arc(cx(lp.x), cy(lp.y), cell * 0.1, 0, Math.PI * 2); ctx.fill();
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
      acc += dt;
      let steps = 0;
      while (acc >= TICK_MS && steps++ < 8) { acc -= TICK_MS; step(); }
      updateMeter();
    }
    if (level) draw();
  }

  const onResize = () => draw();

  return {
    start(saved) {
      if (saved) save = { ...save, ...saved };
      window.addEventListener('resize', onResize);
      if (save.current && allLevels.some((l) => l.id === save.current)) openLevel(save.current);
      else showLevels();
      lastT = performance.now();
      raf = requestAnimationFrame(loop);
    },
    pause() { active = false; },
    resume() { active = true; lastT = performance.now(); },
    getState() { return save; },
    getSummary() { return `${totalStars()} of ${allLevels.length * 3} stars`; },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      link.remove();
      root.innerHTML = '';
    }
  };
}
