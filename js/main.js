// Ourcade shell: Home screen, game host, pause menu, settings, autosave.
import { games, categories } from '../games/registry.js';
import { loadGame, saveGame, exportAll, importAll } from './save.js';
import { getSettings, setSetting, buzz } from './settings.js';
import { icons } from './icons.js';

const app = document.getElementById('app');
const AUTOSAVE_MS = 3000;

let active = null;      // { meta, inst, timer, paused }
let installEvent = null;
let launching = false;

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

function card(g, compact) {
  const save = g.comingSoon ? null : loadGame(g.id);
  const status = g.comingSoon
    ? `<span class="pill">${icons.lock}<span>Coming soon</span></span>`
    : save ? `<span class="pill accent"></span>` : '';
  const c = el(`
    <button type="button" class="card ${compact ? 'compact' : ''} ${g.comingSoon ? 'soon' : ''}" style="--accent:${g.color}" ${g.comingSoon ? 'disabled' : ''}>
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
  if (save) c.querySelector('.pill.accent').textContent = save.summary || 'In progress';
  if (!g.comingSoon) c.addEventListener('click', () => { buzz(); openGame(g.id); });
  return c;
}

function row(title, list, compact = false) {
  const sec = el(`<section class="shelf"><h2 class="shelf-title">${title}</h2><div class="shelf-row ${compact ? 'compact-row' : ''}"></div></section>`);
  const r = sec.querySelector('.shelf-row');
  list.forEach((g) => r.appendChild(card(g, compact)));
  return sec;
}

function featured(game) {
  const save = loadGame(game.id);
  const section = el(`
    <section class="featured" aria-labelledby="featured-title">
      <div class="featured-copy">
        <p class="feature-label">Featured game</p>
        <h2 id="featured-title">${game.name}</h2>
        <p class="feature-tags">${game.tags.join(' · ')}</p>
        <button type="button" class="btn primary">${icons.play}<span>${save ? 'Resume game' : 'Play now'}</span></button>
      </div>
      <div class="featured-art"><img src="${game.banner}" alt="" draggable="false"></div>
    </section>`);
  section.querySelector('button').addEventListener('click', () => { buzz(); openGame(game.id); });
  return section;
}

function renderHome() {
  const ready = !!navigator.serviceWorker?.controller;
  const screen = el(`
    <div class="shell">
      <main class="home">
        <div class="home-inner">
          <header class="home-header">
            <h1>Ourcade</h1>
            <div class="home-actions">
              <div class="rail-status ${ready ? 'ready' : ''}" id="offline-badge" role="status">${icons.plane}<span>${ready ? 'Offline ready' : 'Offline setup'}</span></div>
              <button type="button" class="chip install" id="install-btn" ${installEvent ? '' : 'hidden'}>${icons.download}<span>Install</span></button>
              <button type="button" class="icon-btn" id="settings-btn" aria-label="Settings">${icons.gear}</button>
            </div>
          </header>
          <div class="chips" id="chips" role="group" aria-label="Game categories"></div>
          <div id="shelves"></div>
        </div>
      </main>
    </div>`);

  const chips = screen.querySelector('#chips');
  const shelves = screen.querySelector('#shelves');
  const library = games.filter((game) => game.id !== 'continental-drift' && game.offline !== false);
  const playable = library.filter((game) => !game.comingSoon && game.path);
  const spotlight = playable[0];

  function renderShelves() {
    const matches = (game) => activeChip === 'All' || game.tags.includes(activeChip);
    const visible = playable.filter(matches);
    const upcoming = library.filter((game) => game.comingSoon && matches(game));

    shelves.replaceChildren();
    if (activeChip === 'All' && spotlight) shelves.appendChild(featured(spotlight));
    const started = visible
      .map((game) => ({ game, save: loadGame(game.id) }))
      .filter(({ save }) => save)
      .sort((a, b) => b.save.updatedAt - a.save.updatedAt)
      .map(({ game }) => game);
    if (started.length) shelves.appendChild(row('Continue playing', started, true));

    const remaining = visible.filter((game) => activeChip !== 'All' || game !== spotlight);
    if (remaining.length) shelves.appendChild(row(activeChip === 'All' ? 'More games' : activeChip, remaining));
    if (upcoming.length) shelves.appendChild(row('Coming soon', upcoming));
    if (!visible.length && !upcoming.length) shelves.appendChild(el('<p class="muted empty">No games in this category yet.</p>'));
  }

  for (const category of categories.filter((item) => item === 'All' || library.some((game) => game.tags.includes(item)))) {
    const button = el(`<button type="button" class="chip" aria-pressed="${category === activeChip}">${category}</button>`);
    button.addEventListener('click', () => {
      if (activeChip === category) return;
      buzz();
      chips.querySelector('[aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
      button.setAttribute('aria-pressed', 'true');
      activeChip = category;
      renderShelves();
    });
    chips.appendChild(button);
  }

  const install = screen.querySelector('#install-btn');
  install.addEventListener('click', async () => {
    const prompt = installEvent;
    if (!prompt) return;
    installEvent = null;
    install.hidden = true;
    await prompt.prompt();
  });

  renderShelves();
  app.replaceChildren(screen);
  screen.querySelector('#settings-btn').addEventListener('click', openSettings);
}

// ---------- Game host ----------
async function openGame(id) {
  const meta = games.find((g) => g.id === id);
  if (!meta || meta.comingSoon || active || launching) return;
  launching = true;
  let mod;
  try {
    mod = await import(meta.path);
  } catch (error) {
    console.error('Could not load game', error);
    const message = el('<p class="launch-error" role="alert"></p>');
    message.textContent = `Could not load ${meta.name}. Try again.`;
    const shelves = app.querySelector('#shelves');
    shelves?.querySelector('.launch-error')?.remove();
    shelves?.prepend(message);
    return;
  } finally {
    launching = false;
  }

  app.innerHTML = '';
  const view = el(`
    <main class="game-view">
      <div class="game-root" id="game-root"></div>
      <button class="icon-btn pause-btn" id="pause-btn" aria-label="Pause">${icons.pause}</button>
    </main>`);
  app.appendChild(view);

  const inst = mod.default({
    root: view.querySelector('#game-root'),
    meta,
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

// ---------- Offline library ----------
async function downloadAll(msg) {
  const guests = games.filter((g) => g.guest);
  try {
    const cache = await caches.open('artcade-guests');
    let done = 0, total = 0;
    const lists = await Promise.all(guests.map(async (g) => {
      const base = g.guest.slice(0, g.guest.lastIndexOf('/') + 1);
      const files = await (await fetch(base + 'files.json', { cache: 'no-store' })).json();
      total += files.length;
      return files.map((f) => base + f);
    }));
    for (const list of lists) {
      for (let i = 0; i < list.length; i += 12) {
        const batch = list.slice(i, i + 12);
        await cache.addAll(batch);
        done += batch.length;
        msg.textContent = `Downloading games: ${Math.round((done / total) * 100)}%`;
      }
    }
    if (navigator.storage?.persist) await navigator.storage.persist();
    msg.textContent = `All ${guests.length} guest games are ready for flight.`;
  } catch {
    msg.textContent = 'Download stopped. Connect to wifi and try again.';
  }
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
        <div class="row-title">Offline library</div>
        <p class="muted small">Download every game so the whole library works in airplane mode.</p>
        <div class="row-buttons">
          <button class="btn" data-act="download-all">${icons.plane}<span>Download all games</span></button>
        </div>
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

  overlay.addEventListener('click', async (e) => {
    const act = e.target.closest('[data-act]')?.dataset.act;
    if (act === 'close') { overlay.remove(); if (!active) renderHome(); }
    if (act === 'download-all') downloadAll(msg);
    if (act === 'export') {
      const { text, drawingFailed } = await exportAll();
      const blob = new Blob([text], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `ourcade-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      msg.textContent = drawingFailed
        ? 'Backup exported, but the Sketchpad drawing could not be included.'
        : 'Backup exported.';
    }
    if (act === 'import') overlay.querySelector('#import-file').click();
  });

  overlay.querySelector('#import-file').addEventListener('change', async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      await importAll(await file.text());
      msg.textContent = 'Backup restored.';
    } catch (err) {
      msg.textContent = err.name === 'QuotaExceededError'
        ? 'Storage is full, so only part of the backup was restored.'
        : 'That file is not an arcade backup.';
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
