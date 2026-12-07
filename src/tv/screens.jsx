import { useEffect, useState } from 'preact/hooks';
import { startPairing } from '../store/api.js';
import { fmtTime } from '../lib/dates.js';
import { isTicked, screensOffFor, isFamilyDay, currentVerse, practiceDone } from '../lib/plan.js';
import { poseFor, holdFrame } from '../lib/yoga.js';
import { kidSvg, kidLook } from '../lib/kidFigure.js';
import { speak } from '../lib/speech.js';
import { useBack, useAutoFocus } from './focus.js';
import { errorHint } from '../lib/errors.js';

export function TvAvatar({ kid, size = 64 }) {
  return (
    <div class="tv-avatar" style={{ width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.6}px`, background: (kid?.color || '#888') + '55' }}>
      {kid?.emoji}
    </div>
  );
}

export function TopBar({ kid, right }) {
  return (
    <div class="tv-top">
      {kid && (
        <div class="who">
          <TvAvatar kid={kid} />
          {kid.name}
        </div>
      )}
      <div class="spacer" />
      {right}
    </div>
  );
}

function listWords(items) {
  if (items.length <= 1) return items.join('');
  return items.slice(0, -1).join(', ') + ' and ' + items[items.length - 1];
}

export function Pair() {
  const [code, setCode] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    let current = null;
    let alive = true;
    let retry = null;
    const begin = async () => {
      clearTimeout(retry);
      try {
        current && current.stop();
        current = await startPairing('tv', 'TV');
        if (alive) {
          setCode(current.code);
          setError('');
        } else current.stop();
      } catch (e) {
        if (!alive) return;
        setError(`Could not get a code. ${errorHint(e)} Trying again…`);
        retry = setTimeout(begin, 15000);
      }
    };
    begin();
    // A fresh code every 10 minutes.
    const t = setInterval(begin, 10 * 60 * 1000);
    return () => {
      alive = false;
      clearInterval(t);
      clearTimeout(retry);
      current && current.stop();
    };
  }, []);
  return (
    <div class="tv-screen" style={{ justifyContent: 'center' }}>
      <div style={{ textAlign: 'center', fontSize: '80px' }}>🦋 🐰</div>
      <h1 class="tv-h1">Link this TV</h1>
      <div class="tv-code">{code ? `${code.slice(0, 3)} ${code.slice(3)}` : '··· ···'}</div>
      <p class="tv-sub">On a phone with the J &amp; K app, open Settings › Link a TV or phone, and type this code.</p>
      {error && <p class="tv-sub" style={{ color: '#ffd84d' }}>{error}</p>}
    </div>
  );
}

export function Pick({ family, day, clock, onPick, statusOf }) {
  useAutoFocus([]);
  useBack(null);
  useEffect(() => {
    speak("Who's playing?");
  }, []);
  const off = screensOffFor(family.settings, clock.date);
  return (
    <div class="tv-screen">
      <div class="tv-top">
        <div class="tv-clock">{fmtTime(clock.minutes)}</div>
        <div class="spacer" />
        {isFamilyDay(family, clock.date) && <div class="tv-pill">🎉 Family day</div>}
        <div class="tv-pill">🌙 TV app sleeps at {fmtTime(off)}</div>
      </div>
      <h1 class="tv-h1" style={{ marginTop: '10px' }}>
        Who's playing?
      </h1>
      <div class="tv-kids">
        {(family.kids || []).map((k, i) => (
          <button
            key={k.id}
            class="tv-kid"
            data-focus
            data-autofocus={i === 0 ? '' : undefined}
            style={{ background: `linear-gradient(150deg, ${k.color}, ${k.color}aa)` }}
            onClick={() => onPick(k.id)}
          >
            <div class="face">{k.emoji}</div>
            <div class="nm">{k.name}</div>
            <div class="st">{statusOf(k)}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

function lockedLine(kid, missing, pose) {
  const yoga = missing.find((t) => t.tv === 'yoga');
  const others = missing.filter((t) => t.tv !== 'yoga').map((t) => t.title.toLowerCase());
  let line = `Hi ${kid.name}! `;
  if (yoga) line += `Time for today's yoga pose, ${pose.name}. Press OK to start. `;
  if (others.length) line += `${yoga ? 'And a' : 'A'} grown-up ticks your ${listWords(others)}. `;
  return line + 'Then your TV opens.';
}

export function Locked({ kid, tasks, day, clock, onBack, onYoga }) {
  useBack(onBack);
  useAutoFocus([]);
  const pose = poseFor(clock.date);
  const missing = tasks.filter((t) => !isTicked(day, kid.id, t.id));
  const yogaWaiting = missing.some((t) => t.tv === 'yoga');
  useEffect(() => {
    if (missing.length) speak(lockedLine(kid, missing, pose));
  }, []);
  return (
    <div class="tv-screen">
      <TopBar kid={kid} right={<div class="tv-pill">🔒 TV opens after these</div>} />
      <h1 class="tv-h1" style={{ marginTop: '18px' }}>
        {missing.length === 1 ? 'One more thing first' : 'First, finish these'}
      </h1>
      <div class="tv-tasks">
        {tasks.map((t) => {
          const done = isTicked(day, kid.id, t.id);
          if (t.tv === 'yoga') {
            return (
              <button
                key={t.id}
                class={'tv-task yoga-task' + (done ? ' done' : '')}
                data-focus
                data-autofocus={done ? undefined : ''}
                onClick={() => !done && onYoga()}
              >
                {done && <div class="tick">✓</div>}
                <div class="fig" dangerouslySetInnerHTML={{ __html: kidSvg(holdFrame(pose), { ...kidLook(kid), label: pose.name }) }} />
                <div class="lb">{done ? 'Yoga done!' : `Yoga: ${pose.name}`}</div>
                {!done && <div class="go">▶ Press OK to start</div>}
              </button>
            );
          }
          return (
            <div key={t.id} class={'tv-task' + (done ? ' done' : '')}>
              {done && <div class="tick">✓</div>}
              <div class="ic">{t.emoji}</div>
              <div class="lb">{t.title}</div>
              {!done && <div class="sm">A grown-up ticks it</div>}
            </div>
          );
        })}
      </div>
      <div class="tv-row" style={{ marginTop: 'auto' }}>
        <button class="tv-btn soft" data-focus data-autofocus={yogaWaiting ? undefined : ''} onClick={onBack}>
          ↩ Back
        </button>
      </div>
    </div>
  );
}

export function Celebrate({ kid }) {
  useEffect(() => {
    speak(`Hooray, ${kid.name}! Your TV is open!`);
  }, []);
  return (
    <div class="tv-celebrate">
      <div class="big">🎉</div>
      <h1 class="tv-h1">Well done, {kid.name}!</h1>
      <p class="tv-sub">Your TV is open.</p>
    </div>
  );
}

export function Home({ kid, family, day, shlokas, clock, minutesLeft, yogaTask, onOpen, onBack }) {
  useBack(onBack);
  useAutoFocus([kid.id]);
  useEffect(() => {
    speak(`Hi ${kid.name}! What shall we do?`);
  }, [kid.id]);
  const cv = currentVerse(shlokas, kid.id, clock.date);
  const level = family.memory?.[kid.id]?.missing?.level ?? kid.memoryStart ?? 3;
  const memBest = day?.memory?.[kid.id]?.best;
  const kinds = kid.practice === 'both' ? ['meditation', 'chanting'] : kid.practice && kid.practice !== 'none' ? [kid.practice] : [];
  return (
    <div class="tv-screen">
      <TopBar kid={kid} right={<div class="tv-pill">⏳ {minutesLeft} min left today</div>} />
      <div class={'tv-tiles' + (2 + (yogaTask ? 1 : 0) + kinds.length > 3 ? ' many' : '')}>
        <button class="tv-tile g-orange" data-focus data-autofocus onClick={() => onOpen('shloka')}>
          {day?.shloka?.[kid.id]?.plays ? <div class="done-badge">✓</div> : null}
          <div class="ic">🕉️</div>
          <div class="lb">Shloka</div>
          <div class="sm">{cv ? `Verse ${cv.index + 1}` : 'Listen and say'}</div>
        </button>
        <button class="tv-tile g-blue" data-focus onClick={() => onOpen('memory')}>
          {memBest ? <div class="done-badge">✓</div> : null}
          <div class="ic">🧠</div>
          <div class="lb">Memory</div>
          <div class="sm">{level} pictures</div>
        </button>
        {yogaTask && (
          <button class="tv-tile g-green" data-focus onClick={() => onOpen('yoga')}>
            {isTicked(day, kid.id, yogaTask.id) ? <div class="done-badge">✓</div> : null}
            <div class="ic">🧘</div>
            <div class="lb">Yoga</div>
            <div class="sm">{poseFor(clock.date).name}</div>
          </button>
        )}
        {kinds.map((k) => (
          <button key={k} class={'tv-tile ' + (k === 'meditation' ? 'g-purple' : 'g-gold')} data-focus onClick={() => onOpen(k)}>
            {practiceDone(day, kid.id, k) ? <div class="done-badge">✓</div> : null}
            <div class="ic">{k === 'meditation' ? '🧘' : '🔔'}</div>
            <div class="lb">{k === 'meditation' ? 'Meditation' : 'Chanting'}</div>
            <div class="sm">{k === 'meditation' ? 'Calm breathing' : 'Gayatri and more'}</div>
          </button>
        ))}
      </div>
      <div class="tv-row">
        <button class="tv-btn soft" data-focus onClick={onBack}>
          ↩ Back
        </button>
      </div>
    </div>
  );
}

export function Rest({ kind, kid, onBack }) {
  useBack(onBack || null);
  useAutoFocus([]);
  useEffect(() => {
    if (kind === 'night') speak('Good night! The TV app is sleeping now. See you in the morning.');
    else speak(`That's all the TV for today, ${kid?.name || ''}! See you tomorrow.`);
  }, [kind]);
  return (
    <div class="tv-screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ fontSize: '150px' }}>{kind === 'night' ? '😴' : '🌙'}</div>
      <h1 class="tv-h1">{kind === 'night' ? 'Good night!' : `All done for today${kid ? `, ${kid.name}` : ''}!`}</h1>
      <p class="tv-sub">{kind === 'night' ? 'The TV app is sleeping. It wakes up in the morning.' : 'See you tomorrow. Time to play, read or help at home!'}</p>
      {onBack && (
        <div class="tv-row" style={{ marginTop: '30px' }}>
          <button class="tv-btn soft" data-focus data-autofocus onClick={onBack}>
            ↩ Back
          </button>
        </div>
      )}
    </div>
  );
}
