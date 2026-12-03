// The visitor's own memories — photograph included — live in this browser's IndexedDB.
// Nothing is ever uploaded.

const DB = "horizontal-memory";
const STORE = "entries";
const MAX_SIDE = 2048; // enough for a full-screen picture, small enough for any GPU

let cache = null; // one load per visit, shared by every mount

const open = () =>
  new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });

const run = async (mode, action) => {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req.result);
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
};

const toEntry = ({ id, date, text, photo }) => ({ id, date, text, src: URL.createObjectURL(photo) });

/** Already loaded memories, or `null` before the first load. */
export const cachedEntries = () => cache;

export async function loadEntries() {
  if (cache) return cache;
  try {
    const rows = await run("readonly", (store) => store.getAll());
    cache ??= rows.map(toEntry);
  } catch {
    cache ??= []; // storage blocked (private browsing…): the demo still works
  }
  return cache;
}

/** Saves `{ date, text, photo }` and returns the entry ready to be displayed. Throws if storage refuses. */
export async function addEntry({ date, text, photo }) {
  const row = { id: `u${Date.now()}`, date, text, photo };
  await run("readwrite", (store) => store.put(row));
  // Ask the browser not to evict these photos when disk space runs low (it may silently decline).
  navigator.storage?.persist?.().catch(() => {});
  const entry = toEntry(row);
  cache = [...(cache ?? []), entry];
  return entry;
}

export async function removeEntry(id) {
  await run("readwrite", (store) => store.delete(id));
  cache = (cache ?? []).filter((e) => e.id !== id);
}

export async function clearEntries() {
  await run("readwrite", (store) => store.clear());
  cache = [];
}

/**
 * Turns a file chosen by the visitor into a JPEG of reasonable size.
 * Re-encoding also drops the metadata of the original (including GPS position).
 * Rejects if the browser cannot read the file as an image.
 */
export async function preparePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, MAX_SIDE / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#000"; // transparent areas of a PNG become black, like the page
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) =>
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode"))), "image/jpeg", 0.86),
    );
  } finally {
    URL.revokeObjectURL(url);
  }
}
