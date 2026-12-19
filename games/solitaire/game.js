// Solitaire (Klondike) - Ourcade house game.
// Follows the Ourcade game contract: start(state) pause() resume() getState() getSummary() destroy()

const SUITS = ['♠', '♥', '♦', '♣']; // spade heart diamond club
const RANKS = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const red = (c) => c.s === 1 || c.s === 2;

function newDeal(draw = 1) {
  const deck = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 13; r++) deck.push({ s, r, up: false });
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const tab = [];
  for (let c = 0; c < 7; c++) {
    tab.push(deck.splice(0, c + 1));
    tab[c][c].up = true;
  }
  return { stock: deck, waste: [], found: [[], [], [], []], tab, moves: 0, draw, won: false, wins: 0, played: 0 };
}

export default function createGame({ root, buzz = () => {} }) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./style.css', import.meta.url).href;
  document.head.appendChild(link);

  root.innerHTML = `
    <div class="sol">
      <div class="sol-table"></div>
      <div class="sol-bar">
        <button class="sol-btn" data-act="new">New game</button>
        <button class="sol-btn" data-act="undo">Undo</button>
        <button class="sol-btn" data-act="draw"></button>
        <button class="sol-btn sol-finish" data-act="finish" hidden>Finish</button>
        <span class="sol-moves"></span>
      </div>
      <div class="sol-win" hidden>
        <div class="sol-win-card">
          <h2>You won</h2>
          <p class="sol-win-text"></p>
          <button class="sol-btn primary" data-act="new">Deal again</button>
        </div>
      </div>
    </div>`;
  const wrap = root.querySelector('.sol');
  const table = root.querySelector('.sol-table');
  const movesEl = root.querySelector('.sol-moves');
  const drawBtn = root.querySelector('[data-act=draw]');
  const finishBtn = root.querySelector('[data-act=finish]');
  const winEl = root.querySelector('.sol-win');

  let st = null;
  let history = [];
  let nextDraw = 1;
  let geo = null;
  let drag = null;
  let finishing = null;
  const els = new Map(); // card key -> element

  const key = (c) => `${c.s}-${c.r}`;
  const snapshot = () => JSON.stringify(st);
  function pushHistory() {
    history.push(snapshot());
    if (history.length > 150) history.shift();
  }

  // ---------- layout ----------
  function layout() {
    const W = table.clientWidth, H = table.clientHeight;
    const pad = Math.max(16, W * 0.02);
    const gap = W * 0.014;
    let cw = (W - pad * 2 - gap * 6) / 7;
    cw = Math.min(cw, (H - 140) / 1.4 / 2.6);
    const ch = cw * 1.4;
    const used = cw * 7 + gap * 6;
    const left = (W - used) / 2;
    const top = 72;
    const colX = (i) => left + i * (cw + gap);
    const tabY = top + ch + gap * 1.6;
    geo = { W, H, cw, ch, gap, colX, top, tabY, bottom: H - 12 };
  }

  function colOffsets(col) {
    const down = geo.ch * 0.11, up = geo.ch * 0.27;
    let nd = 0, nu = 0;
    col.forEach((c, i) => { if (i < col.length - 1) c.up ? nu++ : nd++; });
    const need = nd * down + nu * up;
    const room = geo.bottom - geo.tabY - geo.ch;
    const k = need > room && need > 0 ? room / need : 1;
    return { down: down * k, up: up * k };
  }

  function pilePos(type, i) {
    if (type === 'stock') return { x: geo.colX(0), y: geo.top };
    if (type === 'waste') return { x: geo.colX(1), y: geo.top };
    if (type === 'found') return { x: geo.colX(3 + i), y: geo.top };
    return { x: geo.colX(i), y: geo.tabY };
  }

  // ---------- render ----------
  function cardEl(c) {
    let e = els.get(key(c));
    if (!e) {
      e = document.createElement('div');
      e.className = 'sol-card';
      e.innerHTML = `<div class="sol-face ${red(c) ? 'red' : ''}">
          <span class="sol-c1">${RANKS[c.r]}<i>${SUITS[c.s]}</i></span>
          <span class="sol-mid">${c.r > 10 ? RANKS[c.r] : SUITS[c.s]}</span>
          <span class="sol-c2">${RANKS[c.r]}<i>${SUITS[c.s]}</i></span>
        </div><div class="sol-back"></div>`;
      e.dataset.key = key(c);
      table.appendChild(e);
      els.set(key(c), e);
    }
    return e;
  }

  function place(e, x, y, z, up) {
    e.style.width = geo.cw + 'px';
    e.style.height = geo.ch + 'px';
    e.style.transform = `translate(${x}px, ${y}px)`;
    e.style.zIndex = z;
    e.classList.toggle('up', up);
  }

  function slots() {
    table.querySelectorAll('.sol-slot').forEach((s) => s.remove());
    const add = (x, y, cls, label = '') => {
      const s = document.createElement('div');
      s.className = 'sol-slot ' + cls;
      s.style.cssText = `width:${geo.cw}px;height:${geo.ch}px;transform:translate(${x}px,${y}px)`;
      s.innerHTML = label;
      table.appendChild(s);
    };
    const sp = pilePos('stock');
    add(sp.x, sp.y, 'stock-slot', st.stock.length || !st.waste.length ? '' : '<b>&#8635;</b>');
    const wp = pilePos('waste'); add(wp.x, wp.y, 'waste-slot');
    for (let i = 0; i < 4; i++) { const p = pilePos('found', i); add(p.x, p.y, 'found-slot', `<b>${SUITS[i]}</b>`); }
    for (let i = 0; i < 7; i++) { const p = pilePos('tab', i); add(p.x, p.y, 'tab-slot', '<b>K</b>'); }
  }

  function render() {
    layout();
    slots();
    let z = 10;
    const sp = pilePos('stock');
    st.stock.forEach((c, i) => place(cardEl(c), sp.x - Math.min(i, 3) * 0, sp.y, z++, false));
    const wp = pilePos('waste');
    const fan = st.draw === 3 ? 3 : 1;
    const ws = st.waste.length;
    st.waste.forEach((c, i) => {
      const fromTop = ws - 1 - i;
      const off = fromTop < fan ? (fan - 1 - fromTop) * geo.cw * 0.24 : 0;
      place(cardEl(c), wp.x + off, wp.y, z++, true);
    });
    st.found.forEach((pile, i) => {
      const p = pilePos('found', i);
      pile.forEach((c) => place(cardEl(c), p.x, p.y, z++, true));
    });
    st.tab.forEach((col, i) => {
      const p = pilePos('tab', i);
      const o = colOffsets(col);
      let y = p.y;
      col.forEach((c) => { place(cardEl(c), p.x, y, z++, c.up); y += c.up ? o.up : o.down; });
    });
    movesEl.textContent = `Moves ${st.moves}`;
    drawBtn.textContent = `Next deal: Draw ${nextDraw}`;
    finishBtn.hidden = !(canFinish() && !st.won);
    winEl.hidden = !st.won;
    if (st.won) root.querySelector('.sol-win-text').textContent = `${st.moves} moves. ${st.wins} ${st.wins === 1 ? 'win' : 'wins'} so far.`;
  }

  // ---------- rules ----------
  function canFound(c, i) {
    const pile = st.found[i];
    if (c.s !== i) return false;
    return pile.length === 0 ? c.r === 1 : pile[pile.length - 1].r === c.r - 1;
  }
  function canTab(c, i) {
    const col = st.tab[i];
    if (!col.length) return c.r === 13;
    const t = col[col.length - 1];
    return t.up && red(t) !== red(c) && t.r === c.r + 1;
  }
  function flipTops() {
    st.tab.forEach((col) => { const t = col[col.length - 1]; if (t && !t.up) t.up = true; });
  }
  function checkWin() {
    if (st.found.every((p) => p.length === 13) && !st.won) {
      st.won = true; st.wins++; buzz();
    }
  }
  function canFinish() {
    return !st.stock.length && !st.waste.length && st.tab.every((col) => col.every((c) => c.up));
  }

  // source: {type:'waste'|'found'|'tab', i, idx}
  function takeCards(src) {
    if (src.type === 'waste') return st.waste.splice(-1);
    if (src.type === 'found') return st.found[src.i].splice(-1);
    return st.tab[src.i].splice(src.idx);
  }
  function peekCards(src) {
    if (src.type === 'waste') return st.waste.slice(-1);
    if (src.type === 'found') return st.found[src.i].slice(-1);
    return st.tab[src.i].slice(src.idx);
  }

  function tryMove(src, dest) {
    const cards = peekCards(src);
    if (!cards.length) return false;
    if (dest.type === 'found') {
      if (cards.length !== 1 || !canFound(cards[0], dest.i)) return false;
    } else if (dest.type === 'tab') {
      if (src.type === 'tab' && src.i === dest.i) return false;
      if (!canTab(cards[0], dest.i)) return false;
    } else return false;
    pushHistory();
    const moved = takeCards(src);
    (dest.type === 'found' ? st.found[dest.i] : st.tab[dest.i]).push(...moved);
    st.moves++;
    flipTops();
    checkWin();
    return true;
  }

  function autoMove(src) {
    const cards = peekCards(src);
    if (!cards.length) return false;
    if (cards.length === 1) {
      for (let i = 0; i < 4; i++) if (tryMove(src, { type: 'found', i })) return true;
    }
    // prefer a column with cards, then an empty one
    const order = [...Array(7).keys()].sort((a, b) => (st.tab[b].length > 0) - (st.tab[a].length > 0));
    for (const i of order) {
      if (src.type === 'tab' && src.i === i) continue;
      if (!st.tab[i].length && src.type === 'tab' && src.idx === 0) continue; // king already at bottom
      if (tryMove(src, { type: 'tab', i })) return true;
    }
    return false;
  }

  function drawStock() {
    pushHistory();
    if (!st.stock.length) {
      if (!st.waste.length) { history.pop(); return; }
      st.stock = st.waste.reverse().map((c) => ({ ...c, up: false }));
      st.waste = [];
    } else {
      const n = Math.min(st.draw, st.stock.length);
      for (let k = 0; k < n; k++) { const c = st.stock.pop(); c.up = true; st.waste.push(c); }
    }
    st.moves++;
  }

  // ---------- input ----------
  function findSource(e) {
    const k = e.target.closest('.sol-card')?.dataset.key;
    if (!k) return null;
    const match = (c) => key(c) === k;
    if (st.stock.some(match)) return { type: 'stock' };
    if (st.waste.length && match(st.waste[st.waste.length - 1])) return { type: 'waste' };
    for (let i = 0; i < 4; i++) { const p = st.found[i]; if (p.length && match(p[p.length - 1])) return { type: 'found', i }; }
    for (let i = 0; i < 7; i++) {
      const idx = st.tab[i].findIndex(match);
      if (idx >= 0) return st.tab[i][idx].up ? { type: 'tab', i, idx } : { type: 'tabdown', i };
    }
    return null;
  }

  function dropTarget(x, y) {
    const r = table.getBoundingClientRect();
    const px = x - r.left, py = y - r.top;
    const near = (pos) => px >= pos.x - geo.gap / 2 && px <= pos.x + geo.cw + geo.gap / 2;
    if (py < geo.tabY - geo.gap * 0.5) {
      for (let i = 0; i < 4; i++) if (near(pilePos('found', i))) return { type: 'found', i };
      return null;
    }
    for (let i = 0; i < 7; i++) if (near(pilePos('tab', i))) return { type: 'tab', i };
    return null;
  }

  function onDown(e) {
    if (st.won || finishing) return;
    if (e.target.closest('.stock-slot')) { drawStock(); buzz(); render(); return; }
    const src = findSource(e);
    if (!src) return;
    if (src.type === 'stock') { drawStock(); buzz(); render(); return; }
    if (src.type === 'tabdown') return;
    const cards = peekCards(src);
    drag = {
      src, sx: e.clientX, sy: e.clientY, moved: false, pid: e.pointerId,
      els: cards.map((c) => cardEl(c)),
      base: cards.map((c) => { const m = /translate\(([-\d.]+)px, ([-\d.]+)px\)/.exec(cardEl(c).style.transform); return [+m[1], +m[2]]; })
    };
    table.setPointerCapture?.(e.pointerId);
  }
  function onMove(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    drag.els.forEach((el, k) => {
      el.classList.add('dragging');
      el.style.zIndex = 1000 + k;
      el.style.transform = `translate(${drag.base[k][0] + dx}px, ${drag.base[k][1] + dy}px)`;
    });
  }
  function onUp(e) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag; drag = null;
    d.els.forEach((el) => el.classList.remove('dragging'));
    let ok = false;
    if (d.moved) {
      const t = dropTarget(e.clientX, e.clientY);
      if (t) ok = tryMove(d.src, t);
    } else {
      ok = autoMove(d.src);
    }
    if (ok) buzz();
    render();
  }

  function finishStep() {
    for (let i = 0; i < 7; i++) {
      const col = st.tab[i];
      if (!col.length) continue;
      const c = col[col.length - 1];
      for (let f = 0; f < 4; f++) {
        if (canFound(c, f)) { col.pop(); st.found[f].push(c); st.moves++; return true; }
      }
    }
    return false;
  }
  function finish() {
    if (finishing) return;
    pushHistory();
    finishing = setInterval(() => {
      if (!finishStep()) { clearInterval(finishing); finishing = null; checkWin(); render(); return; }
      checkWin();
      render();
      if (st.won) { clearInterval(finishing); finishing = null; }
    }, 90);
  }

  function newGame() {
    const wins = st ? st.wins : 0, played = st ? st.played : 0;
    st = newDeal(nextDraw);
    st.wins = wins; st.played = played + 1;
    history = [];
    els.forEach((e) => e.remove()); els.clear();
    render();
  }

  wrap.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    buzz();
    if (act === 'new') newGame();
    if (act === 'undo' && history.length && !finishing) { st = JSON.parse(history.pop()); render(); }
    if (act === 'draw') { nextDraw = nextDraw === 1 ? 3 : 1; render(); }
    if (act === 'finish') finish();
  });
  table.addEventListener('pointerdown', onDown);
  table.addEventListener('pointermove', onMove);
  table.addEventListener('pointerup', onUp);
  table.addEventListener('pointercancel', onUp);
  const ro = new ResizeObserver(() => st && render());
  ro.observe(table);

  return {
    start(state) {
      if (state && state.tab) {
        st = state; nextDraw = state.nextDraw || state.draw || 1;
        render();
      } else newGame();
    },
    pause() {},
    resume() {},
    getState() { return { ...st, nextDraw }; },
    getSummary() {
      if (!st) return 'New game';
      const done = st.found.reduce((n, p) => n + p.length, 0);
      return st.won ? `${st.wins} ${st.wins === 1 ? 'win' : 'wins'}` : `${done} of 52 home`;
    },
    destroy() {
      clearInterval(finishing);
      ro.disconnect();
      link.remove();
      root.innerHTML = '';
    }
  };
}
