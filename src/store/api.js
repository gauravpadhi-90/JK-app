// The app's data actions, shared by the grown-ups' app and the TV app.

import { firebaseConfig } from '../config.js';
import { createLocalBackend } from './backend-local.js';
import { INC, DEL } from './sentinels.js';
import { DEFAULT_KIDS, DEFAULT_TASKS, DEFAULT_SETTINGS, PLAN_VERSION, migrateFamily } from '../lib/plan.js';
import { secretId, shortId, pairingCode } from '../lib/ids.js';
import { makePin, checkPin } from '../lib/pin.js';

const DEVICE_KEY = 'jk-device-v1';

let backendPromise = null;

/** Firebase when it is set up (and this is not the preview), else this browser only. */
export function getBackend() {
  if (!backendPromise) {
    backendPromise = (async () => {
      if (!__PREVIEW__ && firebaseConfig) {
        const { createFirebaseBackend } = await import('./backend-firebase.js');
        return createFirebaseBackend(firebaseConfig);
      }
      return createLocalBackend();
    })();
  }
  return backendPromise;
}

export function isPreviewData() {
  return __PREVIEW__ || !firebaseConfig;
}

// ---------- this device ----------

// Kept in memory too, for browsers that block storage (then it lasts one visit).
let memoryDevice = null;

export function getDevice() {
  try {
    const saved = JSON.parse(localStorage.getItem(DEVICE_KEY) || 'null');
    if (saved) return saved;
  } catch (e) {
    /* storage blocked */
  }
  return memoryDevice || {};
}

export function setDevice(patch) {
  const next = { ...getDevice(), ...patch };
  memoryDevice = next;
  try {
    localStorage.setItem(DEVICE_KEY, JSON.stringify(next));
  } catch (e) {
    /* private mode: keep for this visit only */
  }
  deviceListeners.forEach((cb) => cb(next));
  return next;
}

export function forgetDevice() {
  memoryDevice = null;
  try {
    localStorage.removeItem(DEVICE_KEY);
  } catch (e) {
    /* ignore */
  }
  deviceListeners.forEach((cb) => cb({}));
}

const deviceListeners = new Set();
export function onDeviceChange(cb) {
  deviceListeners.add(cb);
  return () => deviceListeners.delete(cb);
}

// ---------- paths ----------

const fam = () => {
  const id = getDevice().familyId;
  if (!id) throw new Error('This device is not linked to a family yet.');
  return `families/${id}`;
};
const dayPath = (date) => `${fam()}/days/${date}`;
const shlokaPath = (id) => `${fam()}/shlokas/${id}`;
const audioPath = (id) => `${fam()}/audio/${id}`;

// ---------- family ----------

export async function createFamily({ deviceName, pin, kids }) {
  const b = await getBackend();
  const familyId = secretId(28);
  const pinRecord = await makePin(pin);
  const memory = {};
  for (const k of kids || DEFAULT_KIDS) memory[k.id] = { missing: { level: k.memoryStart || 3 } };
  await b.set(`families/${familyId}`, {
    name: 'J & K',
    createdAt: Date.now(),
    createdBy: deviceName,
    pin: { ...pinRecord, length: String(pin).length },
    kids: kids || DEFAULT_KIDS,
    tasks: DEFAULT_TASKS,
    settings: DEFAULT_SETTINGS,
    memory,
    planVersion: PLAN_VERSION,
  });
  setDevice({ familyId, name: deviceName, kind: 'phone' });
  await noteDevice();
  return familyId;
}

/** Remember which devices are linked (shown in Settings). */
export async function noteDevice() {
  const d = getDevice();
  if (!d.familyId) return;
  const b = await getBackend();
  await b.merge(`${fam()}/devices/${b.uid()}`, { name: d.name || (d.kind === 'tv' ? 'TV' : 'Phone'), kind: d.kind || 'phone', lastSeen: Date.now() });
}

let upgrading = false;

/** The family record, brought up to this version of the plan (and saved so). */
export async function watchFamily(cb, onError) {
  const b = await getBackend();
  return b.watch(
    fam(),
    (data) => {
      const patch = migrateFamily(data);
      if (!patch) return cb(data);
      if (!upgrading) {
        upgrading = true;
        b.merge(fam(), patch)
          .catch(() => {})
          .finally(() => (upgrading = false));
      }
      cb({ ...data, ...patch });
    },
    onError
  );
}

export async function watchDevices(cb) {
  const b = await getBackend();
  return b.watchList(`${fam()}/devices`, cb);
}

/** Merge a partial change into the family document. */
export async function saveFamily(patch) {
  const b = await getBackend();
  await b.merge(fam(), patch);
}

export async function verifyPin(family, pin) {
  return checkPin(family?.pin, pin);
}

export async function changePin(pin) {
  await saveFamily({ pin: { ...(await makePin(pin)), length: String(pin).length } });
}

// ---------- the day ----------

export async function watchDay(date, cb, onError) {
  const b = await getBackend();
  return b.watch(dayPath(date), cb, onError);
}

export async function getDays(dates) {
  const b = await getBackend();
  const out = {};
  await Promise.all(dates.map(async (d) => (out[d] = await b.get(dayPath(d)))));
  return out;
}

export async function tick(date, kidId, taskId, on, extra = {}) {
  const b = await getBackend();
  const by = getDevice().name || 'Someone';
  await b.merge(dayPath(date), { ticks: { [kidId]: { [taskId]: on ? { by, at: Date.now(), ...extra } : DEL } } });
}

export async function addAppSeconds(date, kidId, seconds) {
  const b = await getBackend();
  await b.merge(dayPath(date), { tvSeconds: { [kidId]: INC(seconds) } });
}

export async function addExtraMinutes(date, kidId, minutes) {
  const b = await getBackend();
  await b.merge(dayPath(date), { extraMinutes: { [kidId]: INC(minutes) } });
}

export async function markPractice(date, kidId, kind, info = {}) {
  const b = await getBackend();
  await b.merge(dayPath(date), { practice: { [kidId]: { [kind]: { at: Date.now(), ...info } } } });
}

export async function clearPractice(date, kidId, kind) {
  const b = await getBackend();
  await b.merge(dayPath(date), { practice: { [kidId]: { [kind]: DEL } } });
}

export async function countShlokaPlay(date, kidId) {
  const b = await getBackend();
  await b.merge(dayPath(date), { shloka: { [kidId]: { plays: INC(1) } } });
}

/** Save one memory-game answer: today's best and the level for next time. */
export async function saveMemoryAnswer(date, kidId, { level, correct, nextLevel, bestSoFar }) {
  const b = await getBackend();
  const dayPatch = { memory: { [kidId]: { rounds: INC(1), right: INC(correct ? 1 : 0), game: 'missing' } } };
  if (correct && level > (bestSoFar || 0)) dayPatch.memory[kidId].best = level;
  await b.merge(dayPath(date), dayPatch);
  await b.merge(fam(), { memory: { [kidId]: { missing: { level: nextLevel } } } });
}

// ---------- shlokas ----------

export async function watchShlokas(cb, onError) {
  const b = await getBackend();
  return b.watchList(`${fam()}/shlokas`, cb, onError);
}

export async function addShloka({ kid, title, known, verses, order }) {
  const b = await getBackend();
  const id = shortId(12);
  await b.set(shlokaPath(id), {
    kid,
    title: title.trim(),
    known: !!known,
    order: order ?? Date.now(),
    createdAt: Date.now(),
    fullAudioId: null,
    verses: verses.map((text) => ({ id: shortId(8), text, audioId: null, startedOn: null, learnedOn: null })),
  });
  return id;
}

export async function updateShloka(id, patch) {
  const b = await getBackend();
  await b.merge(shlokaPath(id), patch);
}

/** Mark the verse at `index` learned today; the next verse starts today. */
export async function markVerseLearned(shloka, index, date) {
  const verses = (shloka.verses || []).map((v) => ({ ...v }));
  if (!verses[index]) return;
  verses[index].learnedOn = date;
  if (!verses[index].startedOn) verses[index].startedOn = date;
  const next = verses.findIndex((v, i) => i > index && !v.learnedOn);
  if (next !== -1 && !verses[next].startedOn) verses[next].startedOn = date;
  await updateShloka(shloka.id, { verses });
}

export async function undoVerseLearned(shloka, index) {
  const verses = (shloka.verses || []).map((v) => ({ ...v }));
  if (!verses[index]) return;
  verses[index].learnedOn = null;
  await updateShloka(shloka.id, { verses });
}

/** Note the day a verse was first practised (for "day 3 of this verse"). */
export async function noteVerseStarted(shloka, index, date) {
  const verses = (shloka.verses || []).map((v) => ({ ...v }));
  if (!verses[index] || verses[index].startedOn) return;
  verses[index].startedOn = date;
  await updateShloka(shloka.id, { verses });
}

export async function removeShloka(shloka) {
  const b = await getBackend();
  const audioIds = [shloka.fullAudioId, ...(shloka.verses || []).map((v) => v.audioId)].filter(Boolean);
  await Promise.all(audioIds.map((a) => b.remove(audioPath(a)).catch(() => {})));
  await b.remove(shlokaPath(shloka.id));
}

// ---------- recordings ----------

const audioCache = new Map();

export async function saveAudio({ mime, data, seconds }) {
  const b = await getBackend();
  const id = shortId(14);
  await b.set(audioPath(id), { mime, data, seconds: seconds || 0, createdAt: Date.now(), by: getDevice().name || '' });
  audioCache.set(id, { mime, data, seconds });
  return id;
}

export async function loadAudio(id) {
  if (!id) return null;
  if (audioCache.has(id)) return audioCache.get(id);
  const b = await getBackend();
  const a = await b.get(audioPath(id));
  if (a) audioCache.set(id, a);
  return a;
}

export async function removeAudio(id) {
  if (!id) return;
  audioCache.delete(id);
  const b = await getBackend();
  await b.remove(audioPath(id)).catch(() => {});
}

// ---------- remote control from a phone ----------

export async function sendRemote(key) {
  const b = await getBackend();
  await b.set(`${fam()}/remote/tv`, { key, id: shortId(8), at: Date.now(), by: getDevice().name || '' });
}

export async function watchRemote(cb) {
  const b = await getBackend();
  let lastId = null;
  let first = true;
  return b.watch(`${fam()}/remote/tv`, (data) => {
    if (first) {
      // Ignore the last key pressed before this screen opened.
      first = false;
      lastId = data ? data.id : null;
      return;
    }
    if (!data) return;
    if (data.id !== lastId) {
      lastId = data.id;
      if (Date.now() - (data.at || 0) < 15000) cb(data.key);
    }
  });
}

// ---------- linking a TV or another phone ----------

/** Show a code on a new device and wait until a linked phone enters it. */
export async function startPairing(kind, name, onLinked) {
  const b = await getBackend();
  await b.ready;
  let code = null;
  for (let attempt = 0; attempt < 5 && !code; attempt++) {
    const c = pairingCode();
    try {
      await b.set(`pairing/${c}`, { tvUid: b.uid(), createdAt: Date.now(), kind });
      code = c;
    } catch (e) {
      if (attempt === 4) throw e;
    }
  }
  const stop = b.watch(`pairing/${code}`, async (data) => {
    if (data && data.familyId) {
      setDevice({ familyId: data.familyId, kind, name: name || (kind === 'tv' ? 'TV' : 'Phone') });
      stop();
      await b.remove(`pairing/${code}`).catch(() => {});
      await noteDevice().catch(() => {});
      onLinked && onLinked();
    }
  });
  return { code, stop: () => { stop(); b.remove(`pairing/${code}`).catch(() => {}); } };
}

/** On a linked phone: enter the code shown on the new device. */
export async function claimPairing(code) {
  const b = await getBackend();
  const clean = String(code || '').replace(/\D/g, '');
  if (clean.length !== 6) throw new Error('The code has 6 numbers.');
  try {
    await b.update(`pairing/${clean}`, { familyId: getDevice().familyId, by: getDevice().name || '' });
  } catch (e) {
    throw new Error('That code was not found. Check the numbers on the TV or the new phone and try again.');
  }
}
