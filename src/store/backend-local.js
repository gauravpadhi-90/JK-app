// A backend that keeps everything in this browser (localStorage).
// Used for the preview and for development before Firebase is connected.

import { applyMerge, stripSentinels } from './sentinels.js';

const KEY = 'jk-local-db-v1';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch (e) {
    return {};
  }
}

export function createLocalBackend() {
  let db = load();
  const docWatchers = new Map();
  const listWatchers = new Map();
  let uid = null;
  try {
    uid = sessionStorage.getItem('jk-local-uid');
    if (!uid) {
      uid = 'local-' + Math.random().toString(36).slice(2, 10);
      sessionStorage.setItem('jk-local-uid', uid);
    }
  } catch (e) {
    uid = 'local-' + Math.random().toString(36).slice(2, 10);
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(db));
    } catch (e) {
      /* storage full or blocked: keep working in memory */
    }
  }

  function parentOf(path) {
    const parts = path.split('/');
    return parts.slice(0, -1).join('/');
  }

  function listOf(collectionPath) {
    const prefix = collectionPath + '/';
    const out = [];
    for (const [p, data] of Object.entries(db)) {
      if (p.startsWith(prefix) && !p.slice(prefix.length).includes('/')) {
        out.push({ id: p.slice(prefix.length), ...data });
      }
    }
    return out;
  }

  function notify(path) {
    const data = db[path] ?? null;
    (docWatchers.get(path) || []).forEach((cb) => cb(clone(data)));
    const parent = parentOf(path);
    (listWatchers.get(parent) || []).forEach((cb) => cb(clone(listOf(parent))));
  }

  function notifyAll() {
    for (const p of docWatchers.keys()) (docWatchers.get(p) || []).forEach((cb) => cb(clone(db[p] ?? null)));
    for (const c of listWatchers.keys()) (listWatchers.get(c) || []).forEach((cb) => cb(clone(listOf(c))));
  }

  function clone(v) {
    return v == null ? v : JSON.parse(JSON.stringify(v));
  }

  try {
    window.addEventListener('storage', (e) => {
      if (e.key === KEY) {
        db = load();
        notifyAll();
      }
    });
  } catch (e) {
    /* no cross-tab sync */
  }

  const later = (fn) => Promise.resolve().then(fn);

  return {
    kind: 'local',
    ready: Promise.resolve(),
    uid: () => uid,
    async get(path) {
      return clone(db[path] ?? null);
    },
    async set(path, data) {
      db[path] = stripSentinels(data);
      save();
      later(() => notify(path));
    },
    async merge(path, patch) {
      db[path] = applyMerge(db[path], patch);
      save();
      later(() => notify(path));
    },
    async update(path, patch) {
      if (!db[path]) throw new Error('not-found');
      db[path] = applyMerge(db[path], patch);
      save();
      later(() => notify(path));
    },
    async remove(path) {
      delete db[path];
      save();
      later(() => notify(path));
    },
    watch(path, cb) {
      if (!docWatchers.has(path)) docWatchers.set(path, new Set());
      docWatchers.get(path).add(cb);
      later(() => cb(clone(db[path] ?? null)));
      return () => docWatchers.get(path)?.delete(cb);
    },
    watchList(collectionPath, cb) {
      if (!listWatchers.has(collectionPath)) listWatchers.set(collectionPath, new Set());
      listWatchers.get(collectionPath).add(cb);
      later(() => cb(clone(listOf(collectionPath))));
      return () => listWatchers.get(collectionPath)?.delete(cb);
    },
  };
}
