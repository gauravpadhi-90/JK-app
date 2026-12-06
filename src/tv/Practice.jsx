import { useEffect, useRef, useState } from 'preact/hooks';
import { chantList } from '../lib/plan.js';
import { loadAudio, markPractice } from '../store/api.js';
import { playRecording } from '../lib/audio.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { bell, chime } from '../lib/sound.js';
import { useBack, useAutoFocus } from './focus.js';
import { TopBar } from './screens.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function Meditation({ kid, clock, onBack }) {
  const [minutes, setMinutes] = useState(3);
  const [phase, setPhase] = useState('intro');
  const [breath, setBreath] = useState('out');
  const [elapsed, setElapsed] = useState(0);
  const run = useRef(0);

  const stop = () => {
    run.current += 1;
    stopSpeaking();
  };
  useEffect(() => () => stop(), []);
  useBack(() => {
    stop();
    onBack();
  });
  useAutoFocus([phase]);

  useEffect(() => {
    speak(`Meditation time, ${kid.name}. Sit comfortably and choose how long.`);
  }, []);

  const start = async () => {
    stop();
    const id = run.current;
    setPhase('run');
    setElapsed(0);
    bell();
    const started = Date.now();
    const total = minutes * 60 * 1000;
    const tick = setInterval(() => {
      if (id !== run.current) return clearInterval(tick);
      setElapsed(Date.now() - started);
    }, 500);
    await sleep(2500);
    speak('Close your eyes. Breathe slowly.');
    await sleep(3000);
    let cycle = 0;
    while (id === run.current && Date.now() - started < total - 4000) {
      cycle += 1;
      setBreath('in');
      if (cycle <= 3) speak('Breathe in');
      await sleep(4500);
      if (id !== run.current) break;
      setBreath('out');
      if (cycle <= 3) speak('Breathe out');
      await sleep(5500);
    }
    clearInterval(tick);
    if (id !== run.current) return;
    bell();
    await sleep(3000);
    if (id !== run.current) return;
    setPhase('done');
    speak(`Well done, ${kid.name}. You can open your eyes.`);
    markPractice(clock.date, kid.id, 'meditation', { minutes }).catch(() => {});
  };

  const total = minutes * 60 * 1000;

  if (phase === 'run') {
    return (
      <div class="tv-screen" style={{ background: 'radial-gradient(ellipse at 50% 45%, #1d2350 0%, #07071a 75%)' }}>
        <div class={'breath ' + breath} />
        <div class="breath-word">{breath === 'in' ? 'Breathe in…' : 'Breathe out…'}</div>
        <div class="ring">
          <i style={{ width: `${Math.min(100, (elapsed / total) * 100)}%` }} />
        </div>
        <div class="tv-row" style={{ marginTop: '26px' }}>
          <button
            class="tv-btn soft"
            data-focus
            data-autofocus
            onClick={() => {
              stop();
              setPhase('intro');
            }}
          >
            ■ Stop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="tv-screen">
      <TopBar kid={kid} />
      <div style={{ margin: 'auto', textAlign: 'center' }}>
        <div style={{ fontSize: '120px' }}>{phase === 'done' ? '🌟' : '🧘'}</div>
        <h1 class="tv-h1">{phase === 'done' ? `Well done, ${kid.name}!` : 'Meditation'}</h1>
        <p class="tv-sub">{phase === 'done' ? 'You were calm and still.' : 'Sit comfortably. How long today?'}</p>
        {phase !== 'done' && (
          <div class="tv-row" style={{ marginTop: '28px' }}>
            {[2, 3, 5].map((m) => (
              <button key={m} class={'tv-btn' + (m === minutes ? '' : ' soft')} data-focus data-autofocus={m === minutes ? '' : undefined} onClick={() => setMinutes(m)}>
                {m} min
              </button>
            ))}
          </div>
        )}
        <div class="tv-row" style={{ marginTop: '26px' }}>
          {phase !== 'done' && (
            <button class="tv-btn" data-focus onClick={start}>
              ▶ Start
            </button>
          )}
          <button class="tv-btn soft" data-focus data-autofocus={phase === 'done' ? '' : undefined} onClick={onBack}>
            ↩ Back
          </button>
        </div>
      </div>
    </div>
  );
}

export function Chanting({ kid, shlokas, clock, onBack }) {
  const items = chantList(shlokas, kid.id);
  const [phase, setPhase] = useState('intro');
  const [index, setIndex] = useState(0);
  const run = useRef(0);
  const player = useRef(null);

  const stop = () => {
    run.current += 1;
    player.current && player.current.stop();
    stopSpeaking();
  };
  useEffect(() => () => stop(), []);
  useBack(() => {
    stop();
    onBack();
  });
  useAutoFocus([phase]);

  useEffect(() => {
    speak(items.length ? `Chanting time, ${kid.name}! Let's chant together.` : 'There is nothing to chant yet. Ask a grown-up to add the Gayatri mantra on the phone.');
  }, []);

  const start = async () => {
    stop();
    const id = run.current;
    setPhase('run');
    for (let i = 0; i < items.length; i++) {
      if (id !== run.current) return;
      setIndex(i);
      const it = items[i];
      const a = it.audioId ? await loadAudio(it.audioId).catch(() => null) : null;
      if (id !== run.current) return;
      if (a) {
        const p = playRecording(a.data);
        player.current = p;
        const ok = await p.ended;
        if (!ok) await sleep((a.seconds || 8) * 1000);
      } else {
        await sleep(10000);
      }
      await sleep(1500);
    }
    if (id !== run.current) return;
    setPhase('done');
    chime();
    speak(`Well done, ${kid.name}! Beautiful chanting.`);
    markPractice(clock.date, kid.id, 'chanting', { count: items.length }).catch(() => {});
  };

  if (phase === 'run' && items[index]) {
    const it = items[index];
    return (
      <div class="tv-screen">
        <TopBar kid={kid} right={<div class="tv-pill">🔔 {it.title} · {index + 1} of {items.length}</div>} />
        <div class={(it.text || '').length > 200 ? 'tv-verse tiny' : (it.text || '').length > 120 ? 'tv-verse small' : 'tv-verse'}>{it.text || it.title}</div>
        <div class="tv-state yourturn">🙏 Chant together</div>
        <div class="tv-row" style={{ marginTop: '16px' }}>
          <button
            class="tv-btn soft"
            data-focus
            data-autofocus
            onClick={() => {
              stop();
              setPhase('intro');
            }}
          >
            ■ Stop
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="tv-screen">
      <TopBar kid={kid} />
      <div style={{ margin: 'auto', textAlign: 'center' }}>
        <div style={{ fontSize: '120px' }}>{phase === 'done' ? '🌟' : '🔔'}</div>
        <h1 class="tv-h1">{phase === 'done' ? `Well done, ${kid.name}!` : 'Chanting time'}</h1>
        <p class="tv-sub">
          {phase === 'done'
            ? 'Beautiful chanting.'
            : items.length
            ? items.map((i) => i.title).filter((t, k, a) => a.indexOf(t) === k).join(' · ')
            : 'Nothing to chant yet. A grown-up adds the Gayatri mantra on the phone, marked "she already knows it".'}
        </p>
        <div class="tv-row" style={{ marginTop: '30px' }}>
          {items.length > 0 && phase !== 'done' && (
            <button class="tv-btn" data-focus data-autofocus onClick={start}>
              ▶ Chant with me
            </button>
          )}
          <button class="tv-btn soft" data-focus data-autofocus={!items.length || phase === 'done' ? '' : undefined} onClick={onBack}>
            ↩ Back
          </button>
        </div>
      </div>
    </div>
  );
}
