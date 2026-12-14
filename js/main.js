// Artcade shell: Home screen, game host, pause menu, settings, autosave.
import { games, categories } from '../games/registry.js';
import { loadGame, saveGame, exportAll, importAll } from './save.js';
import { getSettings, setSetting, buzz } from './settings.js';
import { icons } from './icons.js';

const app = document.getElementById('app');
const AUTOSAVE_MS = 3000;

let active = null;      // { meta, inst, timer, paused }
let installEvent = null;

// ---------- helpers ----------
const el = (html) => {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
};

function ago(ts) {
  if (!ts) return '';
  const m = Math.round((Date.now() - ts) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} hr ago`;
  return `${Math.round(h / 24)} days ago`;
}

// ---------- Home ----------
let activeChip = 'All';

function card(g) {
  const save = g.comingSoon ? null : loadGame(g.id);
  const status = g.comingSoon
    ? `<span class="pill">${icons.lock}<span>Coming soon</span></span>`
    : `<span class="pill accent">${save ? (save.summary || 'In progress') : 'New'}</span>`;
  const c = el(`
    <button class="card ${g.comingSoon ? 'soon' : ''}" style="--accent:${g.color}" ${g.comingSoon ? 'disabled' : ''}>
      <div class="card-art"><img src="${g.banner}" alt="" draggable="false"></div>
      <div class="card-info">
        <div class="card-icon">${icons[g.icon]}</div>
        <div class="card-text">
          <div class="card-name">${g.name}</div>
          <div class="card-tags">${g.tags.join(' <span class="dot"></span> ')}</div>
          <div class="card-pills">${status}${save ? `<span class="pill">${ago(save.updatedAt)}</span>` : ''}</div>
        </div>
      </div>
    </button>`);
  if (!g.comingSoon) c.addEventListener('click', () => { buzz(); openGame(g.id); });
  return c;
}

function row(title, list) {
  const sec = el(`<section class="shelf"><h2 class="shelf-title">${title}</h2><div class="shelf-row"></div></section>`);
  const r = sec.querySelector('.shelf-row');
  list.forEach((g) => r.appendChild(card(g)));
  return sec;
}

function renderHome() {
  app.innerHTML = '';
  const ready = !!navigator.serviceWorker?.controller;

  const screen = el(`
    <div class="shell">
      <nav class="rail">
        <div class="rail-brand">${icons.factory}</div>
        <button class="rail-item active">${icons.pad}<span>Games</span></button>
        <button class="rail-item" id="settings-btn">${icons.gear}<span>Settings</span></button>
        <div class="rail-spacer"></div>
        <div class="rail-status ${ready ? 'ready' : ''}" id="offline-badge">${icons.plane}<span>${ready ? 'Offline ready' : 'Caching'}</span></div>
      </nav>
      <main class="home">
        <div class="chips" id="chips"></div>
        <div id="shelves"></div>
      </main>
    </div>`);

  const chips = screen.querySelector('#chips');
  for (const cat of categories) {
    const b = el(`<button class="chip ${cat === activeChip ? 'on' : ''}">${cat}</button>`);
    b.addEventListener('click', () => { buzz(); activeChip = cat; renderHome(); });
    chips.appendChild(b);
  }
  const install = el(`<button class="chip install" id="install-btn" ${installEvent ? '' : 'hidden'}>${icons.download}<span>Install</span></button>`);
  install.addEventListener('click', async () => {
    if (!installEvent) return;
    installEvent.prompt();
    await installEvent.userChoice;
    installEvent = null;
    install.hidden = true;
  });
  chips.appendChild(install);

  const shelves = screen.querySelector('#shelves');
  const filtered = games.filter((g) => activeChip === 'All' || g.tags.includes(activeChip));
  const started = filtered
    .filter((g) => !g.comingSoon && loadGame(g.id))
    .sort((a, b) => loadGame(b.id).updatedAt - loadGame(a.id).updatedAt);
  if (started.length) shelves.appendChild(row('Continue playing', started));
  const rest = filtered.filter((g) => !started.includes(g));
  if (rest.length) shelves.appendChild(row(activeChip === 'All' ? 'All games' : activeChip, rest));
  if (!filtered.length) shelves.appendChild(el('<p class="muted empty">Nothing here yet.</p>'));

  app.appendChild(screen);
  screen.querySelector('#settings-btn').addEventListener('click', () => openSettings());
}

// ---------- Game host ----------
async function openGame(id) {
  const meta = games.find((g) => g.id === id);
  if (!meta || meta.comingSoon) return;
  const mod = await import(meta.path);

  app.innerHTML = '';
  const view = el(`
    <main class="game-view">
      <div class="game-root" id="game-root"></div>
      <button class="icon-btn pause-btn" id="pause-btn" aria-label="Pause">${icons.pause}</button>
    </main>`);
  app.appendChild(view);

  const inst = mod.default({
    root: view.querySelector('#game-root'),
    settings: getSettings,
    buzz
  });
  const saved = loadGame(id);
  inst.start(saved ? saved.state : null);

  active = { meta, inst, paused: false, timer: setInterval(saveActive, AUTOSAVE_MS) };
  saveActive();
  view.querySelector('#pause-btn').addEventListener('click', () => { buzz(); pauseActive(); });
}

function saveActive() {
  if (!active) return;
  saveGame(active.meta.id, active.inst.getState(), active.inst.getSummary());
}

function pauseActive() {
  if (!active || active.paused) return;
  active.paused = true;
  active.inst.pause();
  saveActive();
  showPauseMenu();
}

function resumeActive() {
  if (!active || !active.paused) return;
  active.paused = false;
  active.inst.resume();
}

function closeActive() {
  if (!active) return;
  saveActive();
  clearInterval(active.timer);
  active.inst.destroy();
  active = null;
  renderHome();
}

function showPauseMenu() {
  const overlay = el(`
    <div class="overlay">
      <div class="panel pause-panel" style="--accent:${active.meta.color}">
        <div class="eyebrow">Paused · progress saved</div>
        <h2>${active.meta.name}</h2>
        <button class="btn primary big" data-act="resume">${icons.play}<span>Resume</span></button>
        <button class="btn" data-act="settings">${icons.gear}<span>Settings</span></button>
        <button class="btn" data-act="home">${icons.home}<span>Back to arcade</span></button>
      </div>
    </div>`);
  overlay.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (!act) return;
    buzz();
    if (act === 'resume') { overlay.remove(); resumeActive(); }
    if (act === 'settings') openSettings();
    if (act === 'home') { overlay.remove(); closeActive(); }
  });
  app.appendChild(overlay);
}

// ---------- Settings ----------
function openSettings() {
  const s = getSettings();
  const overlay = el(`
    <div class="overlay">
      <div class="panel settings-panel">
        <div class="panel-head">
          <h2>Settings</h2>
          <button class="icon-btn" data-act="close" aria-label="Close">${icons.close}</button>
        </div>
        <label class="row"><span>Sound</span><input type="checkbox" class="switch" data-set="sound" ${s.sound ? 'checked' : ''}></label>
        <label class="row"><span>Haptics</span><input type="checkbox" class="switch" data-set="haptics" ${s.haptics ? 'checked' : ''}></label>
        <div class="row-title">Backup</div>
        <p class="muted small">Saves live on this tablet. Export a backup before clearing browser data or switching devices.</p>
        <div class="row-buttons">
          <button class="btn" data-act="export">${icons.download}<span>Export save file</span></button>
          <button class="btn" data-act="import">${icons.upload}<span>Import save file</span></button>
          <input type="file" accept="application/json,.json" hidden id="import-file">
        </div>
        <p class="muted small" id="settings-msg"></p>
      </div>
    </div>`);
  const msg = overlay.querySelector('#settings-msg');

  overlay.querySelectorAll('[data-set]').forEach((input) =>
    input.addEventListener('change', () => { setSetting(input.dataset.set, input.checked); buzz(); }));

  overlay.addEventListener('click', (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') { overlay.remove(); if (!active) renderHome(); }
    if (act === 'export') {
      const blob = new Blob([exportAll()], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `artcade-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      msg.textContent = 'Backup exported.';
    }
    if (act === 'import') overlay.querySelector('#import-file').click();
  });

  overlay.querySelector('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      importAll(await file.text());
      msg.textContent = 'Backup restored.';
    } catch {
      msg.textContent = 'That file is not an arcade backup.';
    }
  });

  app.appendChild(overlay);
}

// ---------- App lifecycle ----------
// Leaving the app (tablet locks, switching apps): save and pause.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') { saveActive(); pauseActive(); }
});
window.addEventListener('pagehide', saveActive);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installEvent = e;
  const btn = document.getElementById('install-btn');
  if (btn) btn.hidden = false;
});

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => {
    navigator.serviceWorker.ready.then(() => {
      const badge = document.getElementById('offline-badge');
      if (badge) { badge.classList.add('ready'); badge.querySelector('span').textContent = 'Offline ready'; }
    });
  });
}

renderHome();
