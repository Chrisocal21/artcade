// Sketchpad - Artcade house drawing app, made for the S Pen.
// Follows the Artcade game contract: start(state) pause() resume() getState() getSummary() destroy()
// Drawings are kept in IndexedDB (too big for the shell's localStorage save).

const COLORS = ['#1d1f24', '#ffffff', '#8a8f98', '#c8302c', '#f08a4b', '#f2c94c', '#6fbf73', '#2f8a4a', '#4fb0e0', '#2a6fb0', '#9b7bd4', '#e07aa0', '#8a5a3c', '#f6e3c4'];
const TOOLS = {
  pen: { label: 'Pen', min: 0.25, alpha: 1 },
  pencil: { label: 'Pencil', min: 0.6, alpha: 0.55 },
  marker: { label: 'Marker', min: 1, alpha: 0.35 },
  eraser: { label: 'Eraser', min: 0.6, alpha: 1 }
};
const MAX_STROKES = 120; // older strokes get baked into the base image

// ---------- tiny IndexedDB helper ----------
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('artcade-sketchpad', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pages');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
async function idbPut(k, v) { const d = await db(); return new Promise((res) => { const t = d.transaction('pages', 'readwrite'); t.objectStore('pages').put(v, k); t.oncomplete = res; t.onerror = res; }); }
async function idbGet(k) { const d = await db(); return new Promise((res) => { const q = d.transaction('pages').objectStore('pages').get(k); q.onsuccess = () => res(q.result); q.onerror = () => res(null); }); }

export default function createGame({ root, buzz = () => {} }) {
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = new URL('./style.css', import.meta.url).href;
  document.head.appendChild(link);

  root.innerHTML = `
    <div class="sk">
      <div class="sk-stage"><canvas class="sk-canvas"></canvas></div>
      <div class="sk-bar">
        <div class="sk-group sk-tools">${Object.entries(TOOLS).map(([k, t]) => `<button class="sk-btn" data-tool="${k}">${t.label}</button>`).join('')}</div>
        <div class="sk-group sk-colors">${COLORS.map((c) => `<button class="sk-swatch" data-color="${c}" style="background:${c}" aria-label="Color ${c}"></button>`).join('')}<label class="sk-swatch sk-custom" aria-label="Any color"><input type="color" value="#2a6fb0"></label></div>
        <div class="sk-group sk-size"><span class="sk-dot"></span><input type="range" min="1" max="60" value="6" aria-label="Brush size"></div>
        <div class="sk-group">
          <button class="sk-btn" data-act="undo">Undo</button>
          <button class="sk-btn" data-act="redo">Redo</button>
          <button class="sk-btn" data-act="clear">New page</button>
          <button class="sk-btn" data-act="save">Save image</button>
        </div>
      </div>
      <div class="sk-confirm" hidden><div class="sk-card"><p>Start a new page? This drawing will be cleared.</p><div><button class="sk-btn" data-act="cancel">Keep drawing</button><button class="sk-btn primary" data-act="really-clear">New page</button></div></div></div>
    </div>`;
  const stage = root.querySelector('.sk-stage');
  const canvas = root.querySelector('.sk-canvas');
  const ctx = canvas.getContext('2d');
  const sizeIn = root.querySelector('.sk-size input');
  const dot = root.querySelector('.sk-dot');
  const custom = root.querySelector('.sk-custom input');
  const confirmEl = root.querySelector('.sk-confirm');

  // page is a fixed size in drawing units so it survives rotation and resizes
  const PW = 2400, PH = 1500;
  const base = document.createElement('canvas'); base.width = PW; base.height = PH;
  const bctx = base.getContext('2d');
  bctx.fillStyle = '#ffffff'; bctx.fillRect(0, 0, PW, PH);
  const page = document.createElement('canvas'); page.width = PW; page.height = PH;
  const pctx = page.getContext('2d');

  let strokes = [];
  let redo = [];
  let tool = 'pen', color = '#1d1f24', size = 6;
  let cur = null;
  let penSeen = false;
  let dirty = false;
  let saveTimer = null;
  let view = { s: 1, x: 0, y: 0 };

  // ---------- drawing ----------
  function drawStroke(c, s) {
    const t = TOOLS[s.tool];
    const pts = s.pts;
    if (!pts.length) return;
    c.save();
    c.globalCompositeOperation = s.tool === 'eraser' ? 'destination-out' : 'source-over';
    c.strokeStyle = s.tool === 'eraser' ? '#000' : s.color;
    c.fillStyle = c.strokeStyle;
    c.globalAlpha = t.alpha;
    c.lineCap = 'round'; c.lineJoin = 'round';
    const w = (p) => s.size * (t.min + (1 - t.min) * p);
    if (s.tool === 'marker') {
      // one path so overlaps inside a stroke do not darken
      c.lineWidth = s.size * 1.6;
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        c.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const l = pts[pts.length - 1]; c.lineTo(l[0], l[1]); c.stroke();
    } else if (pts.length === 1) {
      c.beginPath(); c.arc(pts[0][0], pts[0][1], w(pts[0][2]) / 2, 0, Math.PI * 2); c.fill();
    } else {
      for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i];
        c.lineWidth = w((a[2] + b[2]) / 2);
        c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
      }
    }
    c.restore();
  }

  function rebuildPage() {
    pctx.globalCompositeOperation = 'source-over';
    pctx.clearRect(0, 0, PW, PH);
    pctx.drawImage(base, 0, 0);
    strokes.forEach((s) => drawStroke(pctx, s));
  }

  // erasing must not punch through to transparency on the base; compose on a white backing
  function show() {
    const r = stage.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    if (canvas.width !== Math.round(r.width * dpr) || canvas.height !== Math.round(r.height * dpr)) {
      canvas.width = Math.round(r.width * dpr); canvas.height = Math.round(r.height * dpr);
    }
    const s = Math.min(r.width / PW, r.height / PH);
    view = { s, x: (r.width - PW * s) / 2, y: (r.height - PH * s) / 2 };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, r.width, r.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(view.x, view.y, PW * s, PH * s);
    ctx.drawImage(page, view.x, view.y, PW * s, PH * s);
    if (cur) {
      ctx.save(); ctx.translate(view.x, view.y); ctx.scale(s, s);
      drawStroke(ctx, cur);
      ctx.restore();
    }
  }

  function commit(s) {
    strokes.push(s);
    redo = [];
    if (strokes.length > MAX_STROKES) {
      const old = strokes.shift();
      drawStroke(bctx, old);
    }
    drawStroke(pctx, s);
    markDirty();
  }

  // ---------- input ----------
  function toPage(e) {
    const r = canvas.getBoundingClientRect();
    return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s];
  }
  function pressureOf(e) {
    if (e.pointerType === 'pen') return e.pressure || 0.5;
    return 0.6;
  }
  canvas.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'pen') penSeen = true;
    if (penSeen && e.pointerType === 'touch') return; // palm rejection once the S Pen is used
    if (cur) return;
    try { canvas.setPointerCapture(e.pointerId); } catch {}
    const [x, y] = toPage(e);
    cur = { tool, color, size: size / Math.max(view.s, 0.01), pts: [[x, y, pressureOf(e)]], pid: e.pointerId };
    show();
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!cur || e.pointerId !== cur.pid) return;
    const co = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    const evs = co.length ? co : [e];
    for (const ev of evs) {
      const [x, y] = toPage(ev);
      const l = cur.pts[cur.pts.length - 1];
      if (Math.hypot(x - l[0], y - l[1]) < 1.2) continue;
      cur.pts.push([x, y, pressureOf(ev)]);
    }
    show();
  });
  const end = (e) => {
    if (!cur || e.pointerId !== cur.pid) return;
    const s = cur; cur = null; delete s.pid;
    commit(s);
    show();
  };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  // ---------- toolbar ----------
  function refresh() {
    root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tool));
    root.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', b.dataset.color === color));
    root.querySelector('.sk-custom').classList.toggle('on', !COLORS.includes(color));
    root.querySelector('.sk-custom').style.background = COLORS.includes(color) ? '' : color;
    const d = Math.max(4, Math.min(30, size));
    dot.style.width = dot.style.height = d + 'px';
    dot.style.background = tool === 'eraser' ? '#fff' : color;
    root.querySelector('[data-act=undo]').disabled = !strokes.length;
    root.querySelector('[data-act=redo]').disabled = !redo.length;
  }

  root.querySelector('.sk').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tool) { tool = b.dataset.tool; buzz(); }
    if (b.dataset.color) { color = b.dataset.color; if (tool === 'eraser') tool = 'pen'; buzz(); }
    const act = b.dataset.act;
    if (act === 'undo' && strokes.length) { redo.push(strokes.pop()); rebuildPage(); markDirty(); }
    if (act === 'redo' && redo.length) { const s = redo.pop(); strokes.push(s); drawStroke(pctx, s); markDirty(); }
    if (act === 'clear') confirmEl.hidden = false;
    if (act === 'cancel') confirmEl.hidden = true;
    if (act === 'really-clear') {
      confirmEl.hidden = true;
      strokes = []; redo = [];
      bctx.globalCompositeOperation = 'source-over';
      bctx.fillStyle = '#ffffff'; bctx.fillRect(0, 0, PW, PH);
      rebuildPage(); markDirty();
    }
    if (act === 'save') saveImage();
    show(); refresh();
  });
  sizeIn.addEventListener('input', () => { size = +sizeIn.value; refresh(); });
  custom.addEventListener('input', () => { color = custom.value; if (tool === 'eraser') tool = 'pen'; refresh(); });

  function flat() {
    const out = document.createElement('canvas'); out.width = PW; out.height = PH;
    const o = out.getContext('2d');
    o.fillStyle = '#fff'; o.fillRect(0, 0, PW, PH); o.drawImage(page, 0, 0);
    return out;
  }
  function saveImage() {
    flat().toBlob((blob) => {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const d = new Date();
      a.download = `artcade-sketch-${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}-${d.getHours()}${String(d.getMinutes()).padStart(2, '0')}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, 'image/png');
  }

  // ---------- persistence ----------
  function markDirty() {
    dirty = true;
    clearTimeout(saveTimer);
    saveTimer = setTimeout(persist, 1500);
  }
  function persist() {
    if (!dirty) return;
    dirty = false;
    // bake everything into one image; strokes are kept too so undo survives a restart
    base.toBlob((blob) => idbPut('page1', { base: blob, strokes, tool, color, size }), 'image/png');
  }
  async function restore() {
    const d = await idbGet('page1').catch(() => null);
    if (!d) return;
    if (d.base) {
      const img = await createImageBitmap(d.base);
      bctx.drawImage(img, 0, 0);
    }
    strokes = d.strokes || [];
    tool = d.tool || tool; color = d.color || color; size = d.size || size; sizeIn.value = size;
    rebuildPage(); show(); refresh();
  }

  const ro = new ResizeObserver(() => show());
  ro.observe(stage);

  return {
    start() { rebuildPage(); show(); refresh(); restore(); },
    pause() { persist(); },
    resume() {},
    getState() { return { saved: true }; },
    getSummary() { return strokes.length ? 'Drawing in progress' : 'Blank page'; },
    destroy() { persist(); clearTimeout(saveTimer); ro.disconnect(); link.remove(); root.innerHTML = ''; }
  };
}
