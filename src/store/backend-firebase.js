// A backend on Google Firebase (Firestore + anonymous sign-in), so every phone
// and the TV share the same data. Works offline and catches up when back online.

import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInAnonymously } from 'firebase/auth';
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  memoryLocalCache,
  doc,
  collection,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  increment,
  deleteField,
} from 'firebase/firestore';
import { isSentinel, isPlainObject } from './sentinels.js';

function toFirestore(value) {
  if (isSentinel(value)) {
    if (value.__op === 'inc') return increment(value.n);
    if (value.__op === 'del') return deleteField();
  }
  if (isPlainObject(value)) {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = toFirestore(v);
    return out;
  }
  return value;
}

export function createFirebaseBackend(config) {
  const app = initializeApp(config);
  let db;
  try {
    db = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
  } catch (e) {
    db = initializeFirestore(app, { localCache: memoryLocalCache() });
  }
  const auth = getAuth(app);
  let user = null;

  const ready = new Promise((resolve, reject) => {
    const stop = onAuthStateChanged(auth, (u) => {
      if (u) {
        user = u;
        stop();
        resolve();
      }
    });
    signInAnonymously(auth).catch((err) => {
      stop();
      reject(err);
    });
  });

  const ref = (path) => doc(db, path);

  return {
    kind: 'firebase',
    ready,
    uid: () => (user ? user.uid : null),
    async get(path) {
      await ready;
      const snap = await getDoc(ref(path));
      return snap.exists() ? snap.data() : null;
    },
    async set(path, data) {
      await ready;
      await setDoc(ref(path), toFirestore(data));
    },
    async merge(path, patch) {
      await ready;
      await setDoc(ref(path), toFirestore(patch), { merge: true });
    },
    async update(path, patch) {
      await ready;
      await updateDoc(ref(path), toFirestore(patch));
    },
    async remove(path) {
      await ready;
      await deleteDoc(ref(path));
    },
    watch(path, cb, onError) {
      let stop = () => {};
      let cancelled = false;
      ready.then(() => {
        if (cancelled) return;
        stop = onSnapshot(
          ref(path),
          (snap) => cb(snap.exists() ? snap.data() : null),
          (err) => onError && onError(err)
        );
      }, (err) => onError && onError(err));
      return () => {
        cancelled = true;
        stop();
      };
    },
    watchList(collectionPath, cb, onError) {
      let stop = () => {};
      let cancelled = false;
      ready.then(() => {
        if (cancelled) return;
        stop = onSnapshot(
          collection(db, collectionPath),
          (snap) => cb(snap.docs.map((d) => ({ id: d.id, ...d.data() }))),
          (err) => onError && onError(err)
        );
      }, (err) => onError && onError(err));
      return () => {
        cancelled = true;
        stop();
      };
    },
  };
}
