// Storage layer: wraps the File System Access API (a real, user-selected
// local folder) with a transparent fallback to an IndexedDB-backed virtual
// filesystem when that API isn't available (Firefox/Safari, or if the user
// declines the folder picker). Either way, everything stays 100% local.

const DB_NAME = 'wonderworld-db';
const DB_VERSION = 1;

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('files')) db.createObjectStore('files');
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbGet(store, key) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).get(key);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function idbSet(store, key, value) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).put(value, key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbDelete(store, key) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readwrite');
    tx.objectStore(store).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

async function idbKeys(store) {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, 'readonly');
    const req = tx.objectStore(store).getAllKeys();
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

class VirtualBackend {
  constructor() { this.mode = 'virtual'; }

  async connect() { return true; }

  async writeText(path, text) {
    await idbSet('files', path, { type: 'text', data: text });
  }

  async writeBlob(path, blob) {
    await idbSet('files', path, { type: 'blob', data: blob });
  }

  async readText(path) {
    const rec = await idbGet('files', path);
    if (!rec) return null;
    return rec.type === 'text' ? rec.data : null;
  }

  async readBlob(path) {
    const rec = await idbGet('files', path);
    if (!rec) return null;
    return rec.type === 'blob' ? rec.data : null;
  }

  async list(prefix) {
    const keys = await idbKeys('files');
    return keys.filter(k => k.startsWith(prefix));
  }

  async deleteFile(path) {
    await idbDelete('files', path);
  }

  async exists(path) {
    const rec = await idbGet('files', path);
    return !!rec;
  }
}

class FsApiBackend {
  constructor(dirHandle) {
    this.mode = 'fsapi';
    this.root = dirHandle;
  }

  async _dirFor(path, create) {
    const parts = path.split('/').filter(Boolean);
    const fileName = parts.pop();
    let dir = this.root;
    for (const part of parts) {
      dir = await dir.getDirectoryHandle(part, { create });
    }
    return { dir, fileName };
  }

  async writeText(path, text) {
    const { dir, fileName } = await this._dirFor(path, true);
    const fh = await dir.getFileHandle(fileName, { create: true });
    const writable = await fh.createWritable();
    await writable.write(text);
    await writable.close();
  }

  async writeBlob(path, blob) {
    const { dir, fileName } = await this._dirFor(path, true);
    const fh = await dir.getFileHandle(fileName, { create: true });
    const writable = await fh.createWritable();
    await writable.write(blob);
    await writable.close();
  }

  async readText(path) {
    try {
      const { dir, fileName } = await this._dirFor(path, false);
      const fh = await dir.getFileHandle(fileName, { create: false });
      const file = await fh.getFile();
      return await file.text();
    } catch (e) {
      return null;
    }
  }

  async readBlob(path) {
    try {
      const { dir, fileName } = await this._dirFor(path, false);
      const fh = await dir.getFileHandle(fileName, { create: false });
      return await fh.getFile();
    } catch (e) {
      return null;
    }
  }

  async list(prefix) {
    const parts = prefix.split('/').filter(Boolean);
    let dir = this.root;
    const out = [];
    try {
      for (const part of parts) {
        dir = await dir.getDirectoryHandle(part, { create: false });
      }
    } catch (e) {
      return out;
    }
    for await (const [name, handle] of dir.entries()) {
      if (handle.kind === 'file') out.push(prefix.replace(/\/$/, '') + '/' + name);
    }
    return out;
  }

  async deleteFile(path) {
    try {
      const { dir, fileName } = await this._dirFor(path, false);
      await dir.removeEntry(fileName);
    } catch (e) { /* ignore */ }
  }

  async exists(path) {
    try {
      const { dir, fileName } = await this._dirFor(path, false);
      await dir.getFileHandle(fileName, { create: false });
      return true;
    } catch (e) {
      return false;
    }
  }
}

export const Storage = {
  backend: null,
  mode: 'none',

  supportsFsApi() {
    return typeof window.showDirectoryPicker === 'function';
  },

  async tryAutoReconnect() {
    if (!this.supportsFsApi()) return false;
    try {
      const handle = await idbGet('meta', 'dirHandle');
      if (!handle) return false;
      const perm = await handle.queryPermission({ mode: 'readwrite' });
      let granted = perm === 'granted';
      if (!granted) {
        const req = await handle.requestPermission({ mode: 'readwrite' });
        granted = req === 'granted';
      }
      if (granted) {
        this.backend = new FsApiBackend(handle);
        this.mode = 'fsapi';
        return true;
      }
    } catch (e) { /* fall through */ }
    return false;
  },

  // Called from the START button's click handler (needs a user gesture).
  async connect() {
    if (this.supportsFsApi()) {
      try {
        const reconnected = await this.tryAutoReconnect();
        if (!reconnected) {
          const handle = await window.showDirectoryPicker({ mode: 'readwrite' });
          await idbSet('meta', 'dirHandle', handle);
          this.backend = new FsApiBackend(handle);
          this.mode = 'fsapi';
        }
        await this.backend.writeText('.wonderworld-check.txt', 'ok');
        return { mode: 'fsapi' };
      } catch (e) {
        // User cancelled, or FS API blocked — fall back to virtual storage.
      }
    }
    this.backend = new VirtualBackend();
    this.mode = 'virtual';
    return { mode: 'virtual' };
  },

  async writeText(path, text) { return this.backend.writeText(path, text); },
  async writeBlob(path, blob) { return this.backend.writeBlob(path, blob); },
  async readText(path) { return this.backend.readText(path); },
  async readBlob(path) { return this.backend.readBlob(path); },
  async list(prefix) { return this.backend.list(prefix); },
  async deleteFile(path) { return this.backend.deleteFile(path); },
  async exists(path) { return this.backend.exists(path); }
};

const STATE_PATH = 'data/state.json';

export async function loadState() {
  const text = await Storage.readText(STATE_PATH);
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}

export async function saveState(state) {
  await Storage.writeText(STATE_PATH, JSON.stringify(state));
}

function timestampSlug(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
}

export async function writeBackup(state) {
  const path = `backups/wonderworld-backup-${timestampSlug()}.txt`;
  await Storage.writeText(path, JSON.stringify(state, null, 2));
  await pruneOldBackups();
  return path;
}

export async function listBackups() {
  const files = await Storage.list('backups');
  return files.filter(f => f.endsWith('.txt')).sort();
}

function parseBackupDate(path) {
  const m = path.match(/(\d{8})-(\d{6})/);
  if (!m) return null;
  const d = m[1], t = m[2];
  const year = +d.slice(0, 4), month = +d.slice(4, 6) - 1, day = +d.slice(6, 8);
  const hh = +t.slice(0, 2), mm = +t.slice(2, 4), ss = +t.slice(4, 6);
  return new Date(year, month, day, hh, mm, ss);
}

export async function pruneOldBackups() {
  const files = await listBackups();
  if (files.length <= 10) return;
  const twoWeeksAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
  const withDates = files
    .map(f => ({ path: f, date: parseBackupDate(f) }))
    .sort((a, b) => (a.date || 0) - (b.date || 0));
  let remaining = withDates.length;
  for (const entry of withDates) {
    if (remaining <= 10) break;
    if (entry.date && entry.date.getTime() < twoWeeksAgo) {
      await Storage.deleteFile(entry.path);
      remaining--;
    }
  }
}

export async function readBackupFile(path) {
  const text = await Storage.readText(path);
  if (!text) return null;
  try { return JSON.parse(text); } catch (e) { return null; }
}

let imgCounter = 0;
export async function saveImage(folder, blob) {
  const ext = (blob.type && blob.type.split('/')[1]) || 'png';
  const name = `img-${Date.now()}-${imgCounter++}.${ext}`;
  const path = `images/${folder}/${name}`;
  await Storage.writeBlob(path, blob);
  return path;
}

const urlCache = new Map();
export async function imageUrl(path) {
  if (!path) return null;
  if (urlCache.has(path)) return urlCache.get(path);
  const blob = await Storage.readBlob(path);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(path, url);
  return url;
}
