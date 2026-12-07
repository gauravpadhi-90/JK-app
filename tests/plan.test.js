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
  taskDueToday,
  migrateFamily,
  upToDate,
  PLAN_VERSION,
} from '../src/lib/plan.js';
import { POSES, poseFor, holdFrame, breathFrames } from '../src/lib/yoga.js';
import { kidSvg, joints, blendFrames } from '../src/lib/kidFigure.js';
import { exercisesFor, solveFor, drawingFor, meditationFor } from '../src/lib/daily.js';
import { worksheetContent, worksheetSvg, mazeConnected } from '../src/lib/worksheet.js';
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

test('daily tasks and the unlock: meditation and the TV yoga pose', () => {
  const monday = '2026-12-07';
  const sunday = '2026-12-13';
  assert.deepEqual(tasksFor(family, 'kayra', monday).map((t) => t.id), ['meditation', 'yoga', 'solve', 'worksheet', 'outdoor', 'showtell']);
  assert.deepEqual(tasksFor(family, 'jaisvi', monday).map((t) => t.id), ['meditation', 'yoga', 'solve', 'worksheet', 'outdoor', 'drawing', 'showtell']);
  assert.deepEqual(tasksFor(family, 'kayra', sunday).map((t) => t.id), ['meditation', 'yoga', 'family', 'worksheet', 'outdoor']);
  assert.equal(isFamilyDay(family, sunday), true);
  let day = {};
  let s = unlockState(family, day, 'jaisvi', monday);
  assert.equal(s.unlocked, false);
  assert.deepEqual(s.missing.map((t) => t.id), ['meditation', 'yoga']);
  // Worksheet and outdoor play are any time: they do not lock the TV.
  day = { ticks: { jaisvi: { yoga: { by: 'TV', tv: true } } } };
  assert.deepEqual(unlockState(family, day, 'jaisvi', monday).missing.map((t) => t.id), ['meditation']);
  day.ticks.jaisvi.meditation = { by: 'Mummy' };
  assert.equal(unlockState(family, day, 'jaisvi', monday).unlocked, true);
  // Kayra's lock is separate.
  assert.equal(unlockState(family, day, 'kayra', monday).unlocked, false);
  assert.equal(taskDueToday(family, 'drawing', sunday), false);
  assert.equal(taskDueToday(family, 'drawing', monday), true);
});

test('an older family record is brought up to the new plan', () => {
  const old = {
    kids: [
      { id: 'jaisvi', name: 'Jaisvi', practice: 'meditation', memoryStart: 5 },
      { id: 'kayra', name: 'Kayra', practice: 'chanting', memoryStart: 3 },
    ],
    tasks: [
      { id: 'yoga', title: 'Morning yoga', emoji: '🧘', kids: ['jaisvi', 'kayra'], days: [0, 1, 2, 3, 4, 5, 6], unlocks: true },
      { id: 'worksheet', title: 'Worksheet', emoji: '📝', kids: ['jaisvi', 'kayra'], days: [0, 1, 2, 3, 4, 5, 6], unlocks: true },
      { id: 'outdoor', title: 'Outdoor play', emoji: '🌳', kids: ['jaisvi', 'kayra'], days: [0, 1, 2, 3, 4, 5, 6], unlocks: true },
      { id: 'showtell', title: 'Show and tell', emoji: '🎤', kids: ['jaisvi', 'kayra'], days: [1, 2, 3, 4, 5, 6], unlocks: false },
      { id: 'family', title: 'Family activity', emoji: '🎉', kids: ['jaisvi', 'kayra'], days: [0], unlocks: false },
      { id: 'abc123', title: 'Help at home', emoji: '🧹', kids: ['kayra'], days: [6], unlocks: false },
    ],
  };
  const patch = migrateFamily(old);
  assert.equal(patch.planVersion, PLAN_VERSION);
  const byId = Object.fromEntries(patch.tasks.map((t) => [t.id, t]));
  assert.equal(byId.meditation.unlocks, true);
  assert.equal(byId.yoga.unlocks, true);
  assert.equal(byId.yoga.tv, 'yoga');
  assert.equal(byId.worksheet.unlocks, false);
  assert.equal(byId.outdoor.unlocks, false);
  assert.deepEqual(byId.drawing.kids, ['jaisvi']);
  assert.equal(byId.abc123.title, 'Help at home'); // the family's own task stays
  assert.equal(patch.kids[0].practice, 'none');
  assert.equal(patch.kids[1].practice, 'chanting');
  assert.equal(patch.kids[0].worksheet, 'big');
  assert.equal(patch.kids[1].worksheet, 'little');
  // Done once: an up-to-date record needs nothing.
  assert.equal(migrateFamily({ ...old, ...patch }), null);
  assert.equal(migrateFamily(null), null);
  const fam = upToDate(old);
  assert.deepEqual(unlockState(fam, {}, 'kayra', '2026-12-07').missing.map((t) => t.id), ['meditation', 'yoga']);
});

test('a new yoga pose every day, shown step by step on the mat', () => {
  const seen = new Set();
  for (let i = 0; i < POSES.length; i++) seen.add(poseFor(addDays('2026-12-07', i)).id);
  assert.equal(seen.size, POSES.length);
  assert.notEqual(poseFor('2026-12-07').id, poseFor('2026-12-08').id);
  assert.ok(POSES.length >= 20);
  for (const p of POSES) {
    assert.ok(p.steps.length >= 2 && p.steps.length <= 4, p.id);
    assert.ok(p.breaths >= 3 && p.breaths <= 5, p.id);
    const frames = p.steps.map((s) => s.f);
    const bf = breathFrames(p);
    if (bf) frames.push(bf.in, bf.out);
    p.steps.forEach((s, i) => {
      assert.ok(s.say.length > 5, p.id);
      const svg = kidSvg(s.f, { prev: i ? p.steps[i - 1].f : null, mirror: true });
      assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), `${p.id} step ${i + 1}`);
    });
    for (const f of frames) {
      const j = joints(f);
      // Hands and feet stay on or above the mat, inside the picture.
      for (const q of [j.armA[2], j.armB[2], j.legA[2], j.legB[2], j.legA[1], j.legB[1]]) {
        assert.ok(q[1] <= 261 && q[0] >= 10 && q[0] <= 290, `${p.id}: ${q}`);
      }
      assert.ok(j.head[1] + 20 <= 266, `${p.id} head`);
    }
    // Half-way between two steps is still a whole picture.
    const mid = blendFrames(p.steps[0].f, holdFrame(p), 0.5);
    assert.ok(!/NaN/.test(kidSvg(mid)), p.id);
  }
  assert.ok(breathFrames(POSES.find((p) => p.id === 'catcow')));
  assert.equal(breathFrames(POSES.find((p) => p.id === 'mountain')), null);
  // Nothing unsafe for small children.
  assert.ok(!POSES.some((p) => /headstand|shoulder ?stand|wheel/i.test(p.name)));
});

test('the day plan is the same on every device and changes daily', () => {
  assert.deepEqual(exercisesFor('2026-12-07'), exercisesFor('2026-12-07'));
  assert.notDeepEqual(solveFor('2026-12-07'), solveFor('2026-12-08'));
  assert.notEqual(drawingFor('2026-12-07'), drawingFor('2026-12-08'));
  assert.equal(new Set(exercisesFor('2026-12-09').map((e) => e.name)).size, 3);
  assert.ok(meditationFor('2026-12-07').how.length > 10);
});

test('worksheets: a new page each day, solvable mazes, fair memory task', () => {
  const [jaisvi, kayra] = DEFAULT_KIDS;
  const a = worksheetContent(jaisvi, '2026-12-07');
  const b = worksheetContent(jaisvi, '2026-12-08');
  assert.notDeepEqual(a.memory, b.memory);
  assert.deepEqual(worksheetContent(jaisvi, '2026-12-07').memory, a.memory);
  assert.equal(a.memory.length, 4);
  assert.equal(a.recall.length, 8);
  for (const m of a.memory) assert.ok(a.recall.includes(m));
  const k = worksheetContent(kayra, '2026-12-07');
  assert.equal(k.memory.length, 2);
  assert.equal(k.letters.map((l) => l[0]).join(''), 'ABC');
  assert.equal(worksheetContent(kayra, '2026-12-08').letters.map((l) => l[0]).join(''), 'DEF');
  assert.equal(worksheetContent(kayra, '2026-12-15').letters.map((l) => l[0]).join(''), 'YZ');
  assert.equal(worksheetContent(kayra, '2026-12-15').name, 'Kayra');
  assert.ok(k.joinRight.every((p, i) => p !== k.join[i]));
  // The memory pictures appear nowhere else on the page.
  const others = [...k.join, ...k.letters.map((l) => ({ e: l[1] }))].map((p) => p.e);
  for (const m of k.memory) assert.ok(!others.includes(m.e));
  for (let d = 0; d < 40; d++) {
    const date = addDays('2026-12-07', d);
    for (const kid of [jaisvi, kayra]) {
      const c = worksheetContent(kid, date);
      assert.ok(mazeConnected(c.mazeData), `${kid.id} ${date}`);
      if (c.count) assert.ok(c.count.choices.includes(c.count.n));
      const svg = worksheetSvg(kid, date);
      assert.ok(svg.startsWith('<svg') && !/NaN|undefined/.test(svg), `${kid.id} ${date}`);
    }
  }
  // Mazes grow over the weeks.
  assert.ok(worksheetContent(jaisvi, '2026-12-20').maze.cols > a.maze.cols);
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
