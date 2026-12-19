// Where Sketchpad keeps its drawing on the device. Used by the game and by the backup.
// The database keeps the app's first name so existing drawings are still found.
function db() {
  return new Promise((res, rej) => {
    const r = indexedDB.open('artcade-sketchpad', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('pages');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

export async function putPage(key, value) {
  const d = await db();
  try {
    await new Promise((res, rej) => {
      const t = d.transaction('pages', 'readwrite');
      t.objectStore('pages').put(value, key);
      t.oncomplete = res;
      t.onabort = () => rej(t.error);
    });
  } finally { d.close(); }
}

export async function getPage(key) {
  const d = await db();
  try {
    return await new Promise((res, rej) => {
      const q = d.transaction('pages').objectStore('pages').get(key);
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
  } finally { d.close(); }
}
