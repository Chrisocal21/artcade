// Pocket Factory module (placeholder until step 2).
// Shows the game contract every arcade game follows:
//   start(state) pause() resume() getState() getSummary() destroy()

export default function createGame({ root }) {
  const COLS = 14, ROWS = 8;
  let state = { playedMs: 0 };
  let running = false;
  let last = 0;
  let raf = 0;

  root.innerHTML = `
    <div class="pf">
      <div class="pf-bar">
        <div>
          <div class="eyebrow">Pocket Factory</div>
          <div class="pf-title">Engine arrives in step 2</div>
        </div>
        <div class="pf-time" id="pf-time">0:00</div>
      </div>
      <canvas class="pf-canvas" id="pf-canvas"></canvas>
    </div>`;
  const canvas = root.querySelector('#pf-canvas');
  const timeEl = root.querySelector('#pf-time');
  const ctx = canvas.getContext('2d');

  function fmt(ms) {
    const s = Math.floor(ms / 1000);
    return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  }

  function draw() {
    const dpr = window.devicePixelRatio || 1;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (canvas.width !== w * dpr) { canvas.width = w * dpr; canvas.height = h * dpr; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    const cell = Math.floor(Math.min(w / COLS, h / ROWS));
    const ox = Math.floor((w - cell * COLS) / 2), oy = Math.floor((h - cell * ROWS) / 2);

    ctx.strokeStyle = 'rgba(255,255,255,0.07)';
    ctx.lineWidth = 1;
    for (let c = 0; c <= COLS; c++) { ctx.beginPath(); ctx.moveTo(ox + c * cell + .5, oy); ctx.lineTo(ox + c * cell + .5, oy + ROWS * cell); ctx.stroke(); }
    for (let r = 0; r <= ROWS; r++) { ctx.beginPath(); ctx.moveTo(ox, oy + r * cell + .5); ctx.lineTo(ox + COLS * cell, oy + r * cell + .5); ctx.stroke(); }

    // Sample input node and delivery point
    const tile = (c, r, color, label) => {
      const x = ox + c * cell + 4, y = oy + r * cell + 4, s = cell - 8;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.roundRect(x, y, s, s, 8); ctx.fill();
      ctx.fillStyle = '#12161f';
      ctx.font = `600 ${Math.round(cell * 0.22)}px system-ui, sans-serif`;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(label, x + s / 2, y + s / 2);
    };
    tile(1, 3, '#7c9cf0', 'IN');
    tile(12, 4, '#f2a93b', 'OUT');

    // Dashed hint path
    ctx.setLineDash([6, 8]);
    ctx.strokeStyle = 'rgba(242,169,59,0.45)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(ox + 2 * cell, oy + 3.5 * cell);
    ctx.lineTo(ox + 7 * cell, oy + 3.5 * cell);
    ctx.lineTo(ox + 7 * cell, oy + 4.5 * cell);
    ctx.lineTo(ox + 12 * cell, oy + 4.5 * cell);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function loop(t) {
    if (!running) return;
    state.playedMs += Math.min(t - last, 250);
    last = t;
    timeEl.textContent = fmt(state.playedMs);
    raf = requestAnimationFrame(loop);
  }

  const onResize = () => draw();

  return {
    start(saved) {
      if (saved) state = { ...state, ...saved };
      timeEl.textContent = fmt(state.playedMs);
      window.addEventListener('resize', onResize);
      draw();
      this.resume();
    },
    pause() { running = false; cancelAnimationFrame(raf); },
    resume() { if (running) return; running = true; last = performance.now(); raf = requestAnimationFrame(loop); },
    getState() { return { ...state }; },
    getSummary() { return `${fmt(state.playedMs)} played`; },
    destroy() { this.pause(); window.removeEventListener('resize', onResize); root.innerHTML = ''; }
  };
}
