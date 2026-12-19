// Save service. Everything lives on the device in localStorage,
// except the Sketchpad drawing, which has its own store.
import { getPage, putPage } from '../games/sketchpad/store.js';

const PREFIX = 'arcade:v1:';

export function loadGame(id) {
  try { return JSON.parse(localStorage.getItem(PREFIX + 'game:' + id)); } catch { return null; }
}

export function saveGame(id, state, summary) {
  const record = { state, summary, updatedAt: Date.now() };
  try {
    localStorage.setItem(PREFIX + 'game:' + id, JSON.stringify(record));
    localStorage.setItem(PREFIX + 'last', id);
  } catch { /* storage full: keep playing */ }
  return record;
}

export function clearGame(id) {
  localStorage.removeItem(PREFIX + 'game:' + id);
  if (lastPlayed() === id) localStorage.removeItem(PREFIX + 'last');
}

export function lastPlayed() {
  return localStorage.getItem(PREFIX + 'last');
}

// Backup: everything saved on this address in one JSON file. Guest games save under
// their own names (2048, Evolve, Paint...), so every key is kept, not just arcade ones.
// The Sketchpad drawing goes in as well, with its picture written as text.
export async function exportAll() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    data[k] = localStorage.getItem(k);
  }
  let sketchpad, drawingFailed = false;
  try {
    const page = await getPage('page1');
    if (page) sketchpad = { ...page, base: page.base ? await blobToUrl(page.base) : null };
  } catch { drawingFailed = true; } // the game saves still matter, so export those
  return { text: JSON.stringify({ arcadeBackup: 1, savedAt: new Date().toISOString(), data, sketchpad }), drawingFailed };
}

function blobToUrl(blob) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(blob);
  });
}

export async function importAll(text) {
  const parsed = JSON.parse(text);
  if (!parsed || parsed.arcadeBackup !== 1 || !parsed.data || typeof parsed.data !== 'object') throw new Error('Not an arcade backup');
  for (const [k, v] of Object.entries(parsed.data)) {
    if (typeof v === 'string') localStorage.setItem(k, v);
  }
  const page = parsed.sketchpad;
  if (page && typeof page === 'object') {
    const base = typeof page.base === 'string' && page.base.startsWith('data:image/')
      ? await (await fetch(page.base)).blob() : null;
    await putPage('page1', { ...page, base });
  }
}
