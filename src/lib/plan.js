// The family's plan: default girls, offline tasks and settings, and the rules
// that decide what is due today, when the TV app opens and when it sleeps.

import { parseTime, weekday, daysBetween } from './dates.js';

export const ALL_DAYS = [0, 1, 2, 3, 4, 5, 6];
export const WEEKDAYS_NOT_SUNDAY = [1, 2, 3, 4, 5, 6];

export const DEFAULT_KIDS = [
  { id: 'jaisvi', name: 'Jaisvi', emoji: '🦋', color: '#ff7a59', practice: 'meditation', memoryStart: 5, lookExtra: 0 },
  { id: 'kayra', name: 'Kayra', emoji: '🐰', color: '#3fa7ff', practice: 'chanting', memoryStart: 3, lookExtra: 1.5 },
];

export const DEFAULT_TASKS = [
  { id: 'yoga', title: 'Morning yoga', emoji: '🧘', kids: ['jaisvi', 'kayra'], days: ALL_DAYS, unlocks: true },
  { id: 'worksheet', title: 'Worksheet', emoji: '📝', kids: ['jaisvi', 'kayra'], days: ALL_DAYS, unlocks: true },
  { id: 'outdoor', title: 'Outdoor play', emoji: '🌳', kids: ['jaisvi', 'kayra'], days: ALL_DAYS, unlocks: true },
  { id: 'showtell', title: 'Show and tell', emoji: '🎤', kids: ['jaisvi', 'kayra'], days: WEEKDAYS_NOT_SUNDAY, unlocks: false },
  { id: 'family', title: 'Family activity and a one-minute show', emoji: '🎉', kids: ['jaisvi', 'kayra'], days: [0], unlocks: false },
];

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
  return (family?.tasks || []).filter(
    (t) => (t.kids || []).includes(kidId) && (t.days || ALL_DAYS).includes(wd)
  );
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
