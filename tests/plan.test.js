import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayKey, nowMinutes, weekday, addDays, daysBetween, fmtTime, parseTime, prettyDate } from '../src/lib/dates.js';
import {
  DEFAULT_KIDS,
  DEFAULT_TASKS,
  DEFAULT_SETTINGS,
  stepFor,
  lightsOutFor,
  screensOffFor,
  tvLimitFor,
  isNight,
  tasksFor,
  unlockState,
  appSecondsLeft,
  currentVerse,
  chantList,
  splitVerses,
  isFamilyDay,
} from '../src/lib/plan.js';
import { nextState, makeRound, lookSeconds, rng, clampLevel, PICTURES } from '../src/lib/memory.js';
import { applyMerge, INC, DEL } from '../src/store/sentinels.js';

const family = { kids: DEFAULT_KIDS, tasks: DEFAULT_TASKS, settings: DEFAULT_SETTINGS };

test('dates use India time', () => {
  // 2026-12-06 20:00 UTC is 7 Dec 01:30 in India.
  assert.equal(todayKey(new Date(Date.UTC(2026, 11, 6, 20, 0))), '2026-12-07');
  assert.equal(nowMinutes(new Date(Date.UTC(2026, 11, 6, 20, 0))), 90);
  assert.equal(weekday('2026-12-06'), 0); // Sunday
  assert.equal(weekday('2026-12-07'), 1);
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-12-07', '2026-12-13'), 6);
  assert.equal(fmtTime(parseTime('21:45')), '9:45 pm');
  assert.equal(fmtTime(0), '12:00 am');
  assert.equal(fmtTime(12 * 60), '12:00 pm');
  assert.equal(prettyDate('2026-12-07'), 'Mon, 7 Dec');
});

test('sleep plan steps', () => {
  assert.equal(stepFor(DEFAULT_SETTINGS.lightsOut, '2026-12-08').time, '21:45');
  assert.equal(stepFor(DEFAULT_SETTINGS.lightsOut, '2026-12-11').time, '21:30');
  assert.equal(stepFor(DEFAULT_SETTINGS.lightsOut, '2027-03-01').time, '21:30');
  // Before the first step, the first step is used.
  assert.equal(stepFor(DEFAULT_SETTINGS.lightsOut, '2026-12-01').time, '21:45');
  assert.equal(lightsOutFor(DEFAULT_SETTINGS, '2026-12-07'), 21 * 60 + 45);
  assert.equal(screensOffFor(DEFAULT_SETTINGS, '2026-12-07'), 20 * 60 + 45);
  assert.equal(tvLimitFor(DEFAULT_SETTINGS, '2026-12-07'), 75);
  assert.equal(tvLimitFor(DEFAULT_SETTINGS, '2026-12-12'), 60);
  assert.equal(isNight(DEFAULT_SETTINGS, '2026-12-07', 20 * 60 + 44), false);
  assert.equal(isNight(DEFAULT_SETTINGS, '2026-12-07', 20 * 60 + 45), true);
  assert.equal(isNight(DEFAULT_SETTINGS, '2026-12-07', 4 * 60), true);
  assert.equal(isNight(DEFAULT_SETTINGS, '2026-12-07', 7 * 60), false);
});

test('offline tasks and the unlock', () => {
  const monday = '2026-12-07';
  const sunday = '2026-12-13';
  assert.deepEqual(tasksFor(family, 'kayra', monday).map((t) => t.id), ['yoga', 'worksheet', 'outdoor', 'showtell']);
  assert.deepEqual(tasksFor(family, 'kayra', sunday).map((t) => t.id), ['yoga', 'worksheet', 'outdoor', 'family']);
  assert.equal(isFamilyDay(family, sunday), true);
  let day = {};
  let s = unlockState(family, day, 'jaisvi', monday);
  assert.equal(s.unlocked, false);
  assert.equal(s.missing.length, 3);
  day = { ticks: { jaisvi: { yoga: { by: 'Papa' }, worksheet: { by: 'Papa' } } } };
  assert.equal(unlockState(family, day, 'jaisvi', monday).missing.length, 1);
  day.ticks.jaisvi.outdoor = { by: 'Mummy' };
  assert.equal(unlockState(family, day, 'jaisvi', monday).unlocked, true);
  // Kayra's lock is separate.
  assert.equal(unlockState(family, day, 'kayra', monday).unlocked, false);
});

test('TV app time left', () => {
  assert.equal(appSecondsLeft(family, {}, 'jaisvi'), 30 * 60);
  assert.equal(appSecondsLeft(family, { tvSeconds: { jaisvi: 600 } }, 'jaisvi'), 20 * 60);
  assert.equal(appSecondsLeft(family, { tvSeconds: { jaisvi: 1800 }, extraMinutes: { jaisvi: 10 } }, 'jaisvi'), 10 * 60);
  assert.equal(appSecondsLeft(family, { tvSeconds: { jaisvi: 99999 } }, 'jaisvi'), 0);
});

test('current verse and chanting list', () => {
  const shlokas = [
    { id: 'g', kid: 'kayra', title: 'Gayatri', known: true, order: 1, fullAudioId: 'a1', verses: [{ id: 'v', text: 'Om bhur bhuvah svah' }] },
    {
      id: 'm',
      kid: 'kayra',
      title: 'Mahishasura Mardini',
      order: 2,
      verses: [
        { id: 'v1', text: 'ayi giri nandini', startedOn: '2026-12-07', learnedOn: '2026-12-10', audioId: 'a2' },
        { id: 'v2', text: 'suravara varshini', startedOn: '2026-12-10', learnedOn: null },
        { id: 'v3', text: 'ayi jagadamba', startedOn: null, learnedOn: null },
      ],
    },
    { id: 'j', kid: 'jaisvi', title: 'Other', order: 1, verses: [{ id: 'x', text: 'x' }] },
  ];
  const cv = currentVerse(shlokas, 'kayra', '2026-12-16');
  assert.equal(cv.shloka.id, 'm');
  assert.equal(cv.index, 1);
  assert.equal(cv.dayCount, 7);
  assert.equal(currentVerse(shlokas, 'jaisvi', '2026-12-16').verse.id, 'x');
  assert.equal(currentVerse([], 'kayra', '2026-12-16'), null);
  const chant = chantList(shlokas, 'kayra');
  assert.deepEqual(chant.map((c) => c.key), ['g', 'm:v1']);
  assert.equal(chant[0].audioId, 'a1');
});

test('splitting pasted verses', () => {
  assert.deepEqual(splitVerses('a\nb\n\n\nc\n  \n d '), ['a\nb', 'c', 'd']);
  assert.deepEqual(splitVerses(''), []);
});

test('memory level rule: two right add one, two misses take one away', () => {
  let s = { level: 5, right: 0, wrong: 0 };
  s = nextState(s, true);
  assert.equal(s.level, 5);
  s = nextState(s, true);
  assert.equal(s.level, 6);
  s = nextState(s, false);
  assert.equal(s.level, 6);
  s = nextState(s, true); // a right answer breaks the run of misses
  s = nextState(s, false);
  s = nextState(s, false);
  assert.equal(s.level, 5);
  // Never below 2 or above 12.
  assert.equal(nextState(nextState({ level: 2 }, false), false).level, 2);
  assert.equal(nextState(nextState({ level: 12 }, true), true).level, 12);
  assert.equal(clampLevel(40), 12);
});

test('memory rounds are fair', () => {
  const rand = rng(42);
  for (let level = 2; level <= 12; level++) {
    for (let i = 0; i < 50; i++) {
      const r = makeRound(level, rand);
      assert.equal(r.items.length, level);
      assert.equal(new Set(r.items.map((x) => x.e)).size, level);
      assert.equal(r.choices.length, 4);
      assert.equal(new Set(r.choices.map((x) => x.e)).size, 4);
      assert.ok(r.choices.some((c) => c.e === r.missing.e));
      // The wrong choices were never shown.
      const shown = new Set(r.items.map((x) => x.e));
      assert.equal(r.choices.filter((c) => shown.has(c.e)).length, 1);
    }
  }
  assert.equal(new Set(PICTURES.map((p) => p.e)).size, PICTURES.length);
  assert.ok(lookSeconds(3, 1.5) > lookSeconds(3, 0));
});

test('partial updates (local backend)', () => {
  const a = applyMerge({ ticks: { j: { yoga: { by: 'P' } } }, tvSeconds: { j: 30 } }, { ticks: { j: { yoga: DEL, worksheet: { by: 'M' } } }, tvSeconds: { j: INC(15), k: INC(15) } });
  assert.deepEqual(a, { ticks: { j: { worksheet: { by: 'M' } } }, tvSeconds: { j: 45, k: 15 } });
});
