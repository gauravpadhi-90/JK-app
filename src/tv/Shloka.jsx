import { useEffect, useRef, useState } from 'preact/hooks';
import { currentVerse } from '../lib/plan.js';
import { loadAudio, countShlokaPlay, noteVerseStarted } from '../store/api.js';
import { playRecording } from '../lib/audio.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { chime } from '../lib/sound.js';
import { useBack, useAutoFocus } from './focus.js';
import { TopBar } from './screens.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const REPEATS = 3;

function verseClass(text) {
  const n = (text || '').length;
  return n > 260 ? 'tv-verse tiny' : n > 140 ? 'tv-verse small' : 'tv-verse';
}

export function ShlokaScreen({ kid, shlokas, clock, onBack }) {
  const cv = currentVerse(shlokas, kid.id, clock.date);
  const [audio, setAudio] = useState(undefined);
  const [phase, setPhase] = useState('ready');
  const [round, setRound] = useState(0);
  const run = useRef(0);
  const player = useRef(null);

  const stopAll = () => {
    run.current += 1;
    player.current && player.current.stop();
    stopSpeaking();
  };

  useBack(() => {
    stopAll();
    onBack();
  });
  useAutoFocus([cv?.verse?.id, audio === undefined]);

  useEffect(() => () => stopAll(), []);

  useEffect(() => {
    let alive = true;
    setAudio(undefined);
    if (!cv?.verse?.audioId) {
      setAudio(null);
      return;
    }
    loadAudio(cv.verse.audioId)
      .then((a) => alive && setAudio(a || null))
      .catch(() => alive && setAudio(null));
    if (!cv.verse.startedOn) noteVerseStarted(cv.shloka, cv.index, clock.date).catch(() => {});
    return () => {
      alive = false;
    };
  }, [cv?.verse?.id, cv?.verse?.audioId]);

  useEffect(() => {
    if (!cv) speak(`There is no shloka to learn yet, ${kid.name}. Ask a grown-up to add one.`);
    else if (audio === null) speak('This verse has no recording yet. Ask a grown-up to record it on the phone.');
  }, [cv?.verse?.id, audio === null]);

  const playOnce = async (id) => {
    player.current && player.current.stop();
    const p = playRecording(audio.data);
    player.current = p;
    const ok = await p.ended;
    return ok && id === run.current;
  };

  const listen = async () => {
    stopAll();
    const id = run.current;
    setRound(0);
    setPhase('listen');
    await playOnce(id);
    if (id === run.current) setPhase('ready');
  };

  const listenAndRepeat = async () => {
    stopAll();
    const id = run.current;
    const seconds = audio.seconds || 6;
    for (let r = 1; r <= REPEATS; r++) {
      setRound(r);
      setPhase('listen');
      const ok = await playOnce(id);
      if (id !== run.current) return;
      if (!ok) await sleep(seconds * 1000);
      setPhase('turn');
      await sleep(Math.max(2500, seconds * 1300 + 800));
      if (id !== run.current) return;
    }
    setPhase('done');
    chime();
    speak(`Well done, ${kid.name}!`);
    countShlokaPlay(clock.date, kid.id).catch(() => {});
  };

  if (!cv) {
    return (
      <div class="tv-screen">
        <TopBar kid={kid} />
        <div style={{ margin: 'auto', textAlign: 'center' }}>
          <div style={{ fontSize: '120px' }}>🕉️</div>
          <h1 class="tv-h1">No shloka to learn yet</h1>
          <p class="tv-sub">A grown-up adds one on the phone. Chanting is in its own tile.</p>
          <div class="tv-row" style={{ marginTop: '30px' }}>
            <button class="tv-btn soft" data-focus data-autofocus onClick={onBack}>
              ↩ Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const stateText =
    phase === 'listen'
      ? `👂 Listen…${round ? `  (${round} of ${REPEATS})` : ''}`
      : phase === 'turn'
      ? '🗣️ Your turn! Say it'
      : phase === 'done'
      ? `⭐ Well done, ${kid.name}!`
      : audio === undefined
      ? 'Getting the recording…'
      : audio === null
      ? 'No recording yet. Ask a grown-up to record this verse.'
      : '';

  return (
    <div class="tv-screen">
      <TopBar
        kid={kid}
        right={
          <div class="tv-pill">
            🕉️ {cv.shloka.title} · verse {cv.index + 1} of {cv.total}
          </div>
        }
      />
      <div class={verseClass(cv.verse.text)}>{cv.verse.text || '(No words typed for this verse)'}</div>
      <div class={'tv-state' + (phase === 'turn' ? ' yourturn' : '')}>{stateText}</div>
      <div class="tv-row" style={{ marginTop: '18px' }}>
        {audio && (
          <button class="tv-btn" data-focus data-autofocus onClick={listenAndRepeat}>
            🔁 Listen and repeat
          </button>
        )}
        {audio && (
          <button class="tv-btn soft" data-focus onClick={listen}>
            👂 Listen
          </button>
        )}
        <button
          class="tv-btn soft"
          data-focus
          data-autofocus={audio ? undefined : ''}
          onClick={() => {
            stopAll();
            onBack();
          }}
        >
          ↩ Back
        </button>
      </div>
    </div>
  );
}
