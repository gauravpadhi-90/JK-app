import { useState } from 'preact/hooks';
import { prettyDate, fmtTime } from '../lib/dates.js';
import {
  tasksFor,
  unlockState,
  isTicked,
  appSecondsLeft,
  lightsOutFor,
  screensOffFor,
  tvLimitFor,
  isFamilyDay,
  currentVerse,
  practiceDone,
} from '../lib/plan.js';
import { tick, addExtraMinutes, markPractice, clearPractice, markVerseLearned } from '../store/api.js';
import { Avatar, toast } from './ui.jsx';

function fmtClock(ms) {
  const d = new Date(ms);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).toLowerCase();
}

function mins(n) {
  if (n >= 60) {
    const h = Math.floor(n / 60);
    const m = n % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  return `${n} min`;
}

export function Today({ family, day, shlokas, clock, withPin, onRemote }) {
  const date = clock.date;
  const settings = family.settings || {};
  const lightsOut = lightsOutFor(settings, date);
  const screensOff = screensOffFor(settings, date);
  return (
    <div>
      <div class="row" style={{ marginTop: '2px' }}>
        <div class="grow">
          <div style={{ fontWeight: 800, fontSize: '20px' }}>{prettyDate(date, true)}</div>
        </div>
        <button class="btn remote-btn" onClick={onRemote}>
          🎮 Remote
        </button>
      </div>
      {isFamilyDay(family, date) && <div class="banner">🎉 Sunday is the family day: one family activity and a one-minute show by each girl.</div>}
      <div class="info-row" style={{ marginTop: '8px' }}>
        <span class="pill indigo">🌙 Lights out {fmtTime(lightsOut)}</span>
        <span class="pill">📺 TV app sleeps {fmtTime(screensOff)}</span>
        <span class="pill">📺 All TV today: up to {mins(tvLimitFor(settings, date))}</span>
      </div>
      {(family.kids || []).map((kid) => (
        <KidCard key={kid.id} kid={kid} family={family} day={day} shlokas={shlokas} date={date} withPin={withPin} />
      ))}
    </div>
  );
}

function KidCard({ kid, family, day, shlokas, date, withPin }) {
  const tasks = tasksFor(family, kid.id, date);
  const lock = unlockState(family, day, kid.id, date);
  const allowed = (family.settings?.appMinutes ?? 30) + (day?.extraMinutes?.[kid.id] || 0);
  const used = Math.round((day?.tvSeconds?.[kid.id] || 0) / 60);
  const left = Math.round(appSecondsLeft(family, day, kid.id) / 60);
  const memToday = day?.memory?.[kid.id];
  const level = family.memory?.[kid.id]?.missing?.level ?? kid.memoryStart ?? 3;
  const cv = currentVerse(shlokas, kid.id, date);
  const [busyTask, setBusyTask] = useState(null);

  const toggle = async (t) => {
    setBusyTask(t.id);
    try {
      await tick(date, kid.id, t.id, !isTicked(day, kid.id, t.id));
    } catch (e) {
      toast('Could not save. Check the internet.');
    }
    setBusyTask(null);
  };

  const practiceKinds = kid.practice === 'both' ? ['meditation', 'chanting'] : kid.practice && kid.practice !== 'none' ? [kid.practice] : [];

  return (
    <div class="card" style={{ borderTop: `5px solid ${kid.color}` }}>
      <div class="kid-head">
        <Avatar kid={kid} />
        <div class="name">{kid.name}</div>
        {lock.unlocked ? (
          <span class="pill green">📺 TV open</span>
        ) : (
          <span class="pill amber">🔒 {lock.missing.length} to go</span>
        )}
      </div>
      <div>
        {tasks.map((t) => {
          const done = isTicked(day, kid.id, t.id);
          const info = day?.ticks?.[kid.id]?.[t.id];
          return (
            <div
              key={t.id}
              class={'task' + (done ? ' done' : '')}
              role="checkbox"
              aria-checked={done}
              tabIndex={0}
              onClick={() => busyTask !== t.id && toggle(t)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggle(t)}
            >
              <div class="check">{done ? '✓' : ''}</div>
              <div class="t-emoji">{t.emoji}</div>
              <div class="t-text">
                <div class="t-title">
                  {t.title} {t.unlocks && <span class="lock-icon" title="Opens the TV app">🔑</span>}
                </div>
                <div class="t-meta">{done && info ? `Ticked by ${info.by || 'someone'}, ${fmtClock(info.at)}` : t.unlocks ? 'Needed before the TV app opens' : 'Does not lock the TV'}</div>
              </div>
            </div>
          );
        })}
        {!tasks.length && <p class="muted small">No offline tasks today.</p>}
      </div>

      {practiceKinds.map((kind) => {
        const done = practiceDone(day, kid.id, kind);
        const info = day?.practice?.[kid.id]?.[kind];
        return (
          <div class="stat-row" key={kind}>
            <div style={{ fontSize: '22px' }}>{kind === 'meditation' ? '🧘' : '🔔'}</div>
            <div class="s-label">
              <b>{kind === 'meditation' ? 'Meditation' : 'Chanting'}</b>
              <span>{done ? `Done at ${fmtClock(info.at)}${info.minutes ? `, ${info.minutes} min` : ''}` : 'Not yet today'}</span>
            </div>
            {done ? (
              <button class="btn small" onClick={() => clearPractice(date, kid.id, kind)}>
                Undo
              </button>
            ) : (
              <button class="btn small" onClick={() => markPractice(date, kid.id, kind, { by: 'grown-up' })}>
                Done
              </button>
            )}
          </div>
        );
      })}

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>📺</div>
        <div class="s-label">
          <b>TV app time</b>
          <span>
            {used} of {allowed} min used, {left} min left
          </span>
          <div class="bar">
            <i style={{ width: `${Math.min(100, (used / Math.max(1, allowed)) * 100)}%` }} />
          </div>
        </div>
        <button
          class="btn small"
          onClick={() =>
            withPin(async () => {
              await addExtraMinutes(date, kid.id, 10);
              toast(`10 more minutes for ${kid.name} today`);
            }, 'Give 10 more minutes')
          }
        >
          +10 min
        </button>
      </div>

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>🧠</div>
        <div class="s-label">
          <b>Memory game</b>
          <span>
            {memToday?.best ? `Best today: ${memToday.best} pictures` : memToday?.rounds ? 'Played today, no right answer yet' : 'Not played yet today'} · level {level}
          </span>
        </div>
      </div>

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>🕉️</div>
        <div class="s-label">
          <b>Shloka</b>
          <span>
            {cv
              ? `${cv.shloka.title}: verse ${cv.index + 1} of ${cv.total}, day ${cv.dayCount}${cv.dayCount >= 7 ? ' (a week: mark it when she can chant it)' : ''}`
              : 'No verse to learn. Add a shloka in Shlokas.'}
          </span>
        </div>
        {cv && (
          <button
            class="btn small"
            onClick={async () => {
              await markVerseLearned(cv.shloka, cv.index, date);
              toast(`Verse ${cv.index + 1} learned. The next one starts today.`);
            }}
          >
            Learned ✓
          </button>
        )}
      </div>
    </div>
  );
}
