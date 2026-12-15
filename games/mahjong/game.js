// Mahjong (tile matching solitaire) - Artcade house game.
// Follows the Artcade game contract: start(state) pause() resume() getState() getSummary() destroy()
// Every deal is built backwards from a solved board, so it can always be cleared.

// ---------- layout: classic turtle, 144 tiles ----------
function turtle() {
  const p = [];
  const row = (y, a, b, z = 0) => { for (let x = a; x <= b; x++) p.push({ x, y, z }); };
  row(0, 1, 12); row(1, 3, 10); row(2, 2, 11); row(3, 1, 12); row(4, 1, 12); row(5, 2, 11); row(6, 3, 10); row(7, 1, 12);
  p.push({ x: 0, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 }, { x: 14, y: 3.5, z: 0 });
  for (let y = 1; y <= 6; y++) row(y, 4, 9, 1);
  for (let y = 2; y <= 5; y++) row(y, 5, 8, 2);
  for (let y = 3; y <= 4; y++) row(y, 6, 7, 3);
  p.push({ x: 6.5, y: 3.5, z: 4 });
  return p;
}
const POS = turtle();

// ---------- tile kinds ----------
// 0-8 dots, 9-17 bamboo, 18-26 characters, 27-30 winds, 31-33 dragons, 34-37 flowers, 38-41 seasons
const group = (k) => (k >= 38 ? 'season' : k >= 34 ? 'flower' : 'k' + k);
const matches = (a, b) => group(a) === group(b);

const NUM = ['一', '二', '三', '四', '五', '六', '七', '八', '九'];
const WIND = ['東', '南', '西', '北'];
const FLOWER = ['梅', '蘭', '菊', '竹'];
const SEASON = ['春', '夏', '秋', '冬'];
const DOT_POS = [
  [[50, 50]], [[50, 28], [50, 72]], [[28, 24], [50, 50], [72, 76]], [[30, 30], [70, 30], [30, 70], [70, 70]],
  [[30, 28], [70, 28], [50, 50], [30, 72], [70, 72]], [[32, 22], [68, 22], [32, 50], [68, 50], [32, 78], [68, 78]],
  [[25, 18], [50, 28], [75, 38], [32, 62], [68, 62], [32, 84], [68, 84]],
  [[32, 16], [68, 16], [32, 39], [68, 39], [32, 62], [68, 62], [32, 85], [68, 85]],
  [[24, 20], [50, 20], [76, 20], [24, 50], [50, 50], [76, 50], [24, 80], [50, 80], [76, 80]]
];
const DOT_COL = ['#c8302c', '#2a6fb0', '#2f8a4a'];

function face(k) {
  const svg = (inner) => `<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">${inner}</svg>`;
  const text = (t, col, size = 56, y = 68) => `<text x="50" y="${y}" font-size="${size}" text-anchor="middle" fill="${col}" font-weight="700" font-family="'Noto Serif CJK SC','Noto Sans CJK SC',serif">${t}</text>`;
  if (k < 9) {
    const n = k + 1, r = n === 1 ? 24 : n <= 4 ? 13 : 10;
    return svg(DOT_POS[k].map(([x, y], i) => {
      const c = DOT_COL[(i + n) % 3];
      return `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="${c}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="${r * 0.35}" fill="${c}"/>`;
    }).join(''));
  }
  if (k < 18) {
    const n = k - 8;
    if (n === 1) return svg(`<rect x="42" y="10" width="16" height="80" rx="7" fill="#2f8a4a"/><rect x="42" y="47" width="16" height="6" fill="#1d5c30"/><circle cx="50" cy="28" r="6" fill="#c8302c"/>`);
    const cols = n <= 3 ? n : n <= 6 ? 3 : 3;
    const rows = Math.ceil(n / cols);
    const h = 84 / rows - 6;
    let out = '';
    for (let i = 0; i < n; i++) {
      const rI = Math.floor(i / cols), inRow = Math.min(cols, n - rI * cols), cI = i % cols;
      const x = 50 + (cI - (inRow - 1) / 2) * 26, y = 8 + rI * (84 / rows) + 3;
      const c = (i === 0 && n % 2) || n === 9 && i % 3 === 1 ? '#c8302c' : '#2f8a4a';
      out += `<rect x="${x - 6}" y="${y}" width="12" height="${h}" rx="5" fill="${c}"/><rect x="${x - 6}" y="${y + h / 2 - 2}" width="12" height="4" fill="rgba(0,0,0,.25)"/>`;
    }
    return svg(out);
  }
  if (k < 27) return svg(text(NUM[k - 18], '#1d3c7a', 42, 44) + text('萬', '#c8302c', 42, 92));
  if (k < 31) return svg(text(WIND[k - 27], '#1d1f24', 62, 72));
  if (k === 31) return svg(text('中', '#c8302c', 66, 74));
  if (k === 32) return svg(text('發', '#2f8a4a', 62, 72));
  if (k === 33) return svg(`<rect x="18" y="14" width="64" height="72" rx="6" fill="none" stroke="#2a6fb0" stroke-width="7"/><rect x="30" y="26" width="40" height="48" rx="4" fill="none" stroke="#2a6fb0" stroke-width="3"/>`);
  if (k < 38) return svg(`<circle cx="50" cy="30" r="14" fill="#e07aa0"/><circle cx="50" cy="30" r="5" fill="#f2c94c"/>` + text(FLOWER[k - 34], '#8a3a6a', 40, 88));
  return svg(`<circle cx="50" cy="30" r="14" fill="#f2a93b"/>` + text(SEASON[k - 38], '#2a6fb0', 40, 88));
}

// ---------- rules ----------
function isFree(i, alive) {
  const a = POS[i];
  let left = false, right = false;
  for (let j = 0; j < POS.length; j++) {
    if (j === i || !alive[j]) continue;
    const b = POS[j];
    const dx = b.x - a.x, dy = Math.abs(b.y - a.y);
    if (b.z === a.z + 1 && Math.abs(dx) < 1 && dy < 1) return false;
    if (b.z === a.z && dy < 1) { if (dx === -1) left = true; if (dx === 1) right = true; }
  }
  return !(left && right);
}

function shuffled(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Fill the given positions with the given kinds so the board can always be cleared.
function deal(positions, kinds) {
  // pair up kinds
  const byGroup = {};
  kinds.forEach((k) => (byGroup[group(k)] ||= []).push(k));
  let pairs = [];
  Object.values(byGroup).forEach((list) => { shuffled(list); for (let i = 0; i + 1 < list.length; i += 2) pairs.push([list[i], list[i + 1]]); });
  for (let attempt = 0; attempt < 200; attempt++) {
    shuffled(pairs);
    const alive = Array(POS.length).fill(false);
    positions.forEach((i) => (alive[i] = true));
    const out = {};
    let ok = true;
    for (const [ka, kb] of pairs) {
      const free = positions.filter((i) => alive[i] && isFree(i, alive));
      if (free.length < 2) { ok = false; break; }
      // both tiles must be free at the same moment, so pick both from one list
      shuffled(free);
      const a = free[0], b = free[1];
      alive[a] = false;
      alive[b] = false;
      out[a] = ka; out[b] = kb;
    }
    if (ok) return out;
  }
  return null;
}

function newBoard() {
  const kinds = [];
  for (let k = 0; k < 34; k++) for (let c = 0; c < 4; c++) kinds.push(k);
  for (let k = 34; k < 42; k++) kinds.push(k);
  const all = POS.map((_, i) => i);
  const map = deal(all, kinds);
  return { tiles: POS.map((_, i) => map[i]), alive: Array(POS.length).fill(true), moves: 0, wins: 0, played: 0, won: false };
}

export default function createGame({ root, buzz = () => {} }) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./style.css', import.meta.url).href;
  document.head.appendChild(link);

  root.innerHTML = `
    <div class="mj">
      <div class="mj-board"></div>
      <div class="mj-bar">
        <button class="mj-btn" data-act="new">New game</button>
        <button class="mj-btn" data-act="undo">Undo</button>
        <button class="mj-btn" data-act="hint">Hint</button>
        <button class="mj-btn" data-act="shuffle">Shuffle</button>
        <span class="mj-info"></span>
      </div>
      <div class="mj-msg" hidden><div class="mj-msg-card"><h2></h2><p></p><div class="mj-msg-btns"></div></div></div>
    </div>`;
  const board = root.querySelector('.mj-board');
  const info = root.querySelector('.mj-info');
  const msg = root.querySelector('.mj-msg');

  let st = null;
  let history = [];
  let sel = -1;
  let hintTimer = null;
  const els = [];

  function freeList() { return POS.map((_, i) => i).filter((i) => st.alive[i] && isFree(i, st.alive)); }
  function findPair() {
    const f = freeList();
    for (let a = 0; a < f.length; a++) for (let b = a + 1; b < f.length; b++) if (matches(st.tiles[f[a]], st.tiles[f[b]])) return [f[a], f[b]];
    return null;
  }

  function build() {
    board.innerHTML = '';
    els.length = 0;
    POS.forEach((p, i) => {
      const e = document.createElement('div');
      e.className = 'mj-tile';
      e.dataset.i = i;
      e.innerHTML = `<div class="mj-top">${face(st.tiles[i])}</div>`;
      board.appendChild(e);
      els.push(e);
    });
  }

  function render() {
    const W = board.clientWidth, H = board.clientHeight;
    const cols = 15, rows = 8;
    const tw = Math.min((W - 40) / (cols + 0.4), (H - 30) / (rows * 1.28 + 0.4));
    const th = tw * 1.28;
    const lift = tw * 0.13;
    const ox = (W - tw * cols) / 2 + lift * 2, oy = (H - th * rows) / 2 + lift * 2;
    const free = new Set(freeList());
    POS.forEach((p, i) => {
      const e = els[i];
      if (!st.alive[i]) { e.style.display = 'none'; e.classList.remove('hint', 'sel'); return; }
      e.style.display = '';
      e.style.width = tw + 'px';
      e.style.height = th + 'px';
      e.style.transform = `translate(${ox + p.x * tw - p.z * lift}px, ${oy + p.y * th - p.z * lift}px)`;
      e.style.zIndex = p.z * 1000 + Math.round(p.y * 2) * 40 + Math.round(p.x * 2);
      e.style.setProperty('--d', Math.max(3, lift * 0.8) + 'px');
      e.classList.toggle('free', free.has(i));
      e.classList.toggle('sel', i === sel);
    });
    const left = st.alive.filter(Boolean).length;
    info.textContent = `${left} tiles left`;
  }

  function showMsg(title, text, buttons) {
    msg.querySelector('h2').textContent = title;
    msg.querySelector('p').textContent = text;
    msg.querySelector('.mj-msg-btns').innerHTML = buttons.map(([act, label, primary]) => `<button class="mj-btn ${primary ? 'primary' : ''}" data-act="${act}">${label}</button>`).join('');
    msg.hidden = false;
  }

  function checkState() {
    const left = st.alive.filter(Boolean).length;
    if (!left) {
      if (!st.won) { st.won = true; st.wins++; buzz(); }
      showMsg('Cleared', `${st.wins} ${st.wins === 1 ? 'board' : 'boards'} cleared so far.`, [['new', 'Deal again', true]]);
    } else if (!findPair()) {
      showMsg('No moves left', 'Shuffle the tiles that are left, or undo.', [['shuffle', 'Shuffle', true], ['undo', 'Undo']]);
    } else msg.hidden = true;
  }

  function tap(i) {
    if (!st.alive[i] || !isFree(i, st.alive)) { if (sel >= 0) { sel = -1; render(); } return; }
    if (sel === i) { sel = -1; render(); return; }
    if (sel >= 0 && matches(st.tiles[sel], st.tiles[i])) {
      history.push(JSON.stringify(st));
      if (history.length > 150) history.shift();
      st.alive[sel] = false; st.alive[i] = false; st.moves++;
      const a = els[sel], b = els[i];
      sel = -1;
      buzz();
      render();
      checkState();
      return;
    }
    sel = i;
    render();
  }

  function shuffleLeft() {
    const positions = POS.map((_, i) => i).filter((i) => st.alive[i]);
    const kinds = positions.map((i) => st.tiles[i]);
    const map = deal(positions, kinds);
    if (!map) return;
    history.push(JSON.stringify(st));
    positions.forEach((i) => (st.tiles[i] = map[i]));
    sel = -1;
    build(); render(); checkState();
  }

  function hint() {
    const pr = findPair();
    if (!pr) { checkState(); return; }
    clearTimeout(hintTimer);
    pr.forEach((i) => els[i].classList.add('hint'));
    hintTimer = setTimeout(() => pr.forEach((i) => els[i].classList.remove('hint')), 1400);
  }

  function newGame() {
    const wins = st ? st.wins : 0, played = st ? st.played : 0;
    st = newBoard();
    st.wins = wins; st.played = played + 1;
    history = []; sel = -1;
    msg.hidden = true;
    build(); render();
  }

  root.querySelector('.mj').addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act) {
      buzz();
      if (act === 'new') newGame();
      if (act === 'undo' && history.length) { st = JSON.parse(history.pop()); sel = -1; msg.hidden = true; build(); render(); }
      if (act === 'hint') hint();
      if (act === 'shuffle') shuffleLeft();
      return;
    }
  });
  board.addEventListener('pointerdown', (e) => {
    const t = e.target.closest('.mj-tile');
    if (t) tap(+t.dataset.i); else if (sel >= 0) { sel = -1; render(); }
  });
  const ro = new ResizeObserver(() => st && render());
  ro.observe(board);

  return {
    start(state) {
      if (state && state.tiles) { st = state; build(); render(); checkState(); }
      else newGame();
    },
    pause() {},
    resume() {},
    getState() { return st; },
    getSummary() {
      if (!st) return 'New game';
      const left = st.alive.filter(Boolean).length;
      return left ? `${left} tiles left` : `${st.wins} cleared`;
    },
    destroy() { clearTimeout(hintTimer); ro.disconnect(); link.remove(); root.innerHTML = ''; }
  };
}
