// The family's plan: default girls, offline tasks and settings, and the rules
// that decide what is due today, when the TV app opens and when it sleeps.

import { parseTime, weekday, daysBetween } from './dates.js';

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS_NOT_SUNDAY = [1, 2, 3, 4, 5, 6];

// `practice` is what she does on the TV every day besides her shloka (both
// girls meditate offline every morning, so meditation is a task, not this).
// `worksheet` is the kind of printed page: 'big' (older) or 'little' (younger).
export const DEFAULT_KIDS = [
  { id: 'jaisvi', name: 'Jaisvi', emoji: '🦋', color: '#ff7a59', practice: 'none', worksheet: 'big', memoryStart: 5, lookExtra: 0 },
  { id: 'kayra', name: 'Kayra', emoji: '🐰', color: '#3fa7ff', practice: 'chanting', worksheet: 'little', memoryStart: 3, lookExtra: 1.5 },
];

const BOTH = ['jaisvi', 'kayra'];

// The day, in the order it happens. `when`: morning (after waking up), day,
// any (any time), evening. `tv: 'yoga'` = she does it on the TV, which ticks it.
// Tasks with `unlocks` must be done before her TV app opens.
export const DEFAULT_TASKS = [
  { id: 'meditation', title: 'Morning meditation', emoji: '🙏', kids: BOTH, days: ALL_DAYS, unlocks: true, when: 'morning' },
  { id: 'yoga', title: 'Yoga pose on the TV', emoji: '🧘', kids: BOTH, days: ALL_DAYS, unlocks: true, when: 'morning', tv: 'yoga' },
  { id: 'solve', title: 'Solve', emoji: '🧩', kids: BOTH, days: WEEKDAYS_NOT_SUNDAY, unlocks: false, when: 'day' },
  { id: 'worksheet', title: 'Worksheet', emoji: '📝', kids: BOTH, days: ALL_DAYS, unlocks: false, when: 'any' },
  { id: 'outdoor', title: 'Outdoor play', emoji: '🌳', kids: BOTH, days: ALL_DAYS, unlocks: false, when: 'any' },
  { id: 'drawing', title: 'Drawing', emoji: '🖍️', kids: ['jaisvi'], days: WEEKDAYS_NOT_SUNDAY, unlocks: false, when: 'evening' },
  { id: 'showtell', title: 'Show and tell', emoji: '🎤', kids: BOTH, days: WEEKDAYS_NOT_SUNDAY, unlocks: false, when: 'evening' },
  { id: 'family', title: 'Family activity and a one-minute show', emoji: '🎉', kids: BOTH, days: [0], unlocks: false, when: 'day' },
];

export const WHEN = [
  ['morning', 'After waking up'],
  ['day', 'Daytime'],
  ['any', 'Any time'],
  ['evening', 'Evening'],
];

export function whenLabel(when) {
  return (WHEN.find((w) => w[0] === when) || WHEN[2])[1];
}

const WHEN_ORDER = { morning: 0, day: 1, any: 2, evening: 3 };

/** Version of the plan's shape; older family records are brought up to it. */
export const PLAN_VERSION = 2;

/**
 * The changes that bring an older family record up to this version, or null.
 * 7 Dec 2026: both girls meditate after waking up and do the yoga pose of the
 * day on the TV (these two open the TV); worksheet and outdoor play any time;
 * Solve and Jaisvi's drawing added; meditation leaves the TV practice.
 */
export function migrateFamily(family) {
  if (!family || (family.planVersion || 1) >= PLAN_VERSION) return null;
  const kidIds = (family.kids || []).map((k) => k.id);
  const forKids = (ids) => {
    const known = ids.filter((id) => kidIds.includes(id));
    return known.length ? known : ids === BOTH ? kidIds : kidIds.slice(0, 1);
  };
  const def = Object.fromEntries(DEFAULT_TASKS.map((t) => [t.id, t]));
  const old = new Map((family.tasks || []).map((t) => [t.id, t]));
  const tasks = [];
  const put = (id, patch) => {
    const cur = old.get(id);
    tasks.push(cur ? { ...cur, ...patch } : { ...def[id], kids: forKids(def[id].kids) });
    old.delete(id);
  };
  put('meditation', { unlocks: true, when: 'morning' });
  put('yoga', { title: def.yoga.title, unlocks: true, when: 'morning', tv: 'yoga' });
  put('solve', { when: 'day' });
  put('worksheet', { unlocks: false, when: 'any' });
  put('outdoor', { unlocks: false, when: 'any' });
  put('drawing', { when: 'evening' });
  put('showtell', { when: 'evening' });
  put('family', { when: 'day' });
  for (const t of old.values()) tasks.push({ when: 'any', ...t });
  const kids = (family.kids || []).map((k, i) => ({
    ...k,
    practice: k.practice === 'meditation' ? 'none' : k.practice === 'both' ? 'chanting' : k.practice || 'none',
    worksheet: k.worksheet || (k.id === 'kayra' || i > 0 ? 'little' : 'big'),
  }));
  return { tasks, kids, planVersion: PLAN_VERSION };
}

/** A family record as this version of the app expects it. */
export function upToDate(family) {
  const patch = migrateFamily(family);
  return patch ? { ...family, ...patch } : family;
}

export const DEFAULT_SETTINGS = {
  // Minutes each girl may use the TV app per day (counts toward the TV limit).
  appMinutes: 30,
  // Lights-out steps agreed in the growth plan; the newest step on or before a date applies.
  lightsOut: [
    { from: '2026-12-07', time: '21:45' },
    { from: '2026-12-11', time: '21:30' },
  ],
  // The TV app goes to sleep this many minutes before lights out.
  screensOffBefore: 60,
  // The TV app wakes up at this time.
  morningOpen: '05:00',
  // Whole-day TV limit for the family plan (shown to grown-ups).
  tvLimit: [
    { from: '2026-11-28', minutes: 75 },
    { from: '2026-12-12', minutes: 60 },
  ],
  // The family day (0 = Sunday).
  familyDay: 0,
};

/** The newest step whose `from` is on or before the date. */
export function stepFor(list, dateKey) {
  let best = null;
  for (const s of list || []) {
    if (s.from <= dateKey && (!best || s.from >= best.from)) best = s;
  }
  return best || (list && list.length ? [...list].sort((a, b) => (a.from < b.from ? -1 : 1))[0] : null);
}

export function lightsOutFor(settings, dateKey) {
  const s = stepFor(settings?.lightsOut, dateKey);
  return s ? parseTime(s.time) : parseTime('21:30');
}

export function screensOffFor(settings, dateKey) {
  return lightsOutFor(settings, dateKey) - (settings?.screensOffBefore ?? 60);
}

export function tvLimitFor(settings, dateKey) {
  const s = stepFor(settings?.tvLimit, dateKey);
  return s ? s.minutes : 60;
}

/** True when the TV app should be asleep (after screens-off, before morning). */
export function isNight(settings, dateKey, nowMin) {
  const off = screensOffFor(settings, dateKey);
  const open = parseTime(settings?.morningOpen || '05:00');
  return nowMin >= off || nowMin < open;
}

export function kidById(family, kidId) {
  return (family?.kids || []).find((k) => k.id === kidId) || null;
}

/** Offline tasks due today for one girl. */
export function tasksFor(family, kidId, dateKey) {
  const wd = weekday(dateKey);
  return (family?.tasks || [])
    .map((t, i) => [t, i])
    .filter(([t]) => (t.kids || []).includes(kidId) && (t.days || ALL_DAYS).includes(wd))
    .sort((a, b) => (WHEN_ORDER[a[0].when] ?? 2) - (WHEN_ORDER[b[0].when] ?? 2) || a[1] - b[1])
    .map(([t]) => t);
}

/** True when any girl has this task today. */
export function taskDueToday(family, taskId, dateKey) {
  return (family?.kids || []).some((k) => tasksFor(family, k.id, dateKey).some((t) => t.id === taskId));
}

export function isTicked(day, kidId, taskId) {
  return !!day?.ticks?.[kidId]?.[taskId];
}

/** Which offline tasks still stand between a girl and the TV app. */
export function unlockState(family, day, kidId, dateKey) {
  const required = tasksFor(family, kidId, dateKey).filter((t) => t.unlocks);
  const missing = required.filter((t) => !isTicked(day, kidId, t.id));
  return { required, missing, unlocked: missing.length === 0 };
}

/** Seconds of TV-app time left today for one girl. */
export function appSecondsLeft(family, day, kidId) {
  const allowed = ((family?.settings?.appMinutes ?? 30) + (day?.extraMinutes?.[kidId] || 0)) * 60;
  const used = day?.tvSeconds?.[kidId] || 0;
  return Math.max(0, allowed - used);
}

export function isFamilyDay(family, dateKey) {
  return weekday(dateKey) === (family?.settings?.familyDay ?? 0);
}

/** Shlokas for one girl, in order. */
export function shlokasFor(shlokas, kidId) {
  return (shlokas || [])
    .filter((s) => s.kid === kidId)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

/**
 * The verse a girl is learning now: the first verse not yet learned, in the
 * first shloka she is still learning. Known shlokas (already learned, kept for
 * chanting) are skipped.
 */
export function currentVerse(shlokas, kidId, dateKey) {
  for (const s of shlokasFor(shlokas, kidId)) {
    if (s.known) continue;
    const verses = s.verses || [];
    const index = verses.findIndex((v) => !v.learnedOn);
    if (index === -1) continue;
    const verse = verses[index];
    const started = verse.startedOn || dateKey;
    return {
      shloka: s,
      verse,
      index,
      total: verses.length,
      dayCount: Math.max(1, daysBetween(started, dateKey) + 1),
    };
  }
  return null;
}

/** What a girl chants every day: known shlokas, then verses she has learned. */
export function chantList(shlokas, kidId) {
  const out = [];
  for (const s of shlokasFor(shlokas, kidId)) {
    if (s.known) {
      out.push({ key: s.id, title: s.title, text: (s.verses || []).map((v) => v.text).join('\n\n'), audioId: s.fullAudioId || null });
    } else {
      for (const v of s.verses || []) {
        if (v.learnedOn) out.push({ key: `${s.id}:${v.id}`, title: s.title, text: v.text, audioId: v.audioId || null });
      }
    }
  }
  return out;
}

export function practiceDone(day, kidId, kind) {
  return !!day?.practice?.[kidId]?.[kind];
}

/** Split pasted text into verses: a blank line between verses. */
export function splitVerses(text) {
  return String(text || '')
    .replace(/\r/g, '')
    .split(/\n\s*\n/)
    .map((v) => v.trim())
    .filter(Boolean);
}
