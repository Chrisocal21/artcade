// Save service. Everything lives on the device in localStorage.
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

// Backup: every arcade key in one JSON file.
export function exportAll() {
  const data = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k.startsWith(PREFIX)) data[k] = localStorage.getItem(k);
  }
  return JSON.stringify({ arcadeBackup: 1, savedAt: new Date().toISOString(), data }, null, 2);
}

export function importAll(text) {
  const parsed = JSON.parse(text);
  if (!parsed || parsed.arcadeBackup !== 1 || typeof parsed.data !== 'object') throw new Error('Not an arcade backup');
  for (const [k, v] of Object.entries(parsed.data)) {
    if (k.startsWith(PREFIX)) localStorage.setItem(k, v);
  }
}
