import { useEffect, useRef, useState } from 'preact/hooks';
import { makeRound, lookSeconds, nextState, clampLevel, ROUNDS_PER_GAME } from '../lib/memory.js';
import { saveMemoryAnswer } from '../store/api.js';
import { speak } from '../lib/speech.js';
import { chime, softNo } from '../lib/sound.js';
import { useBack, useAutoFocus, useIntercept, ensureFocus } from './focus.js';
import { TopBar } from './screens.jsx';

const CHEERS = ['Yes!', 'Super!', 'Well done!', 'Great memory!', 'You got it!'];

export function MemoryGame({ kid, family, day, clock, onBack }) {
  const startLevel = clampLevel(family.memory?.[kid.id]?.missing?.level ?? kid.memoryStart ?? 3);
  const [state, setState] = useState({ level: startLevel, right: 0, wrong: 0 });
  const [phase, setPhase] = useState('intro');
  const [round, setRound] = useState(null);
  const [roundNo, setRoundNo] = useState(0);
  const [results, setResults] = useState([]);
  const [chosen, setChosen] = useState(null);
  const [timerOn, setTimerOn] = useState(false);
  const [bestThisGame, setBestThisGame] = useState(0);
  const timers = useRef([]);
  const bestToday = useRef(day?.memory?.[kid.id]?.best || 0);

  const later = (fn, ms) => timers.current.push(setTimeout(fn, ms));
  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  useBack(() => {
    clearTimers();
    onBack();
  });
  // While pictures are showing, ignore the arrow keys and OK.
  useIntercept((a) => (phase === 'look' || phase === 'cover' || phase === 'result') && a !== 'back' && a !== 'home');
  useAutoFocus([phase]);

  useEffect(() => {
    if (phase === 'intro') speak(`What's missing? Look at the pictures carefully, ${kid.name}. One will hide!`);
  }, []);

  const startRound = (level, n) => {
    clearTimers();
    const r = makeRound(level);
    setRound(r);
    setChosen(null);
    setRoundNo(n);
    setPhase('look');
    setTimerOn(false);
    speak('Look carefully!');
    later(() => setTimerOn(true), 50);
    const secs = lookSeconds(level, kid.lookExtra || 0);
    later(() => setPhase('cover'), secs * 1000);
    later(() => {
      setPhase('ask');
      speak('Which one is missing?');
    }, secs * 1000 + 1200);
  };

  const begin = () => {
    setResults([]);
    setBestThisGame(0);
    startRound(state.level, 1);
  };

  const answer = (pic) => {
    if (phase !== 'ask') return;
    const correct = pic.e === round.missing.e;
    const level = state.level;
    const next = nextState(state, correct);
    setChosen(pic.e);
    setPhase('result');
    setState(next);
    setResults((r) => [...r, correct]);
    if (correct) {
      chime();
      speak(`${CHEERS[Math.floor(Math.random() * CHEERS.length)]} It was the ${round.missing.n}!`);
      setBestThisGame((b) => Math.max(b, level));
    } else {
      softNo();
      speak(`Good try! It was the ${round.missing.n}.`);
    }
    saveMemoryAnswer(clock.date, kid.id, { level, correct, nextLevel: next.level, bestSoFar: bestToday.current }).catch(() => {});
    if (correct && level > bestToday.current) bestToday.current = level;
    later(() => {
      if (roundNo >= ROUNDS_PER_GAME) {
        setPhase('summary');
      } else {
        startRound(next.level, roundNo + 1);
      }
    }, 2600);
  };

  useEffect(() => {
    if (phase === 'summary') {
      speak(bestThisGame ? `Great playing, ${kid.name}! You remembered ${bestThisGame} pictures!` : `Good playing, ${kid.name}! Let's try again another time.`);
    }
    if (phase === 'ask') setTimeout(() => ensureFocus(true), 30);
  }, [phase]);

  const dots = (
    <div class="mem-dots">
      {Array.from({ length: ROUNDS_PER_GAME }, (_, i) => (
        <i key={i} class={results[i] === true ? 'r' : results[i] === false ? 'w' : ''} />
      ))}
    </div>
  );

  if (phase === 'intro' || phase === 'summary') {
    return (
      <div class="tv-screen">
        <TopBar kid={kid} right={<div class="tv-pill">🧠 {state.level} pictures</div>} />
        <div style={{ margin: 'auto', textAlign: 'center' }}>
          <div style={{ fontSize: '120px' }}>{phase === 'intro' ? '🧠' : bestThisGame ? '🌟' : '👍'}</div>
          <h1 class="tv-h1">{phase === 'intro' ? "What's missing?" : bestThisGame ? `You remembered ${bestThisGame} pictures!` : 'Good playing!'}</h1>
          <p class="tv-sub">{phase === 'intro' ? 'Look at the pictures. One will hide. Find it!' : 'Want to play again?'}</p>
          {phase === 'summary' && <div style={{ marginTop: '16px' }}>{dots}</div>}
          <div class="tv-row" style={{ marginTop: '34px' }}>
            <button class="tv-btn" data-focus data-autofocus onClick={begin}>
              {phase === 'intro' ? '▶ Start' : '🔁 Play again'}
            </button>
            <button
              class="tv-btn soft"
              data-focus
              onClick={() => {
                clearTimers();
                onBack();
              }}
            >
              ↩ Back
            </button>
          </div>
        </div>
      </div>
    );
  }

  const many = round.items.length > 7;
  const secs = lookSeconds(round.items.length, kid.lookExtra || 0);

  return (
    <div class="tv-screen" style={{ paddingTop: '30px' }}>
      <TopBar kid={kid} right={dots} />
      <div class="tv-state" style={{ marginTop: '4px' }}>
        {phase === 'look' ? '👀 Look carefully!' : phase === 'cover' ? '🙈 Hiding…' : phase === 'ask' ? '❓ Which one is missing?' : chosen === round.missing.e ? '🎉 Yes!' : `It was the ${round.missing.n}`}
      </div>
      {phase === 'look' && (
        <div class="mem-timer">
          <i style={{ width: timerOn ? '0%' : '100%', transition: timerOn ? `width ${secs}s linear` : 'none' }} />
        </div>
      )}
      <div class={'mem-grid' + (many ? ' many' : '')}>
        {round.items.map((it, i) => {
          if (phase === 'cover') return <div key={i} class="mem-card cover">?</div>;
          if (phase === 'look') return <div key={i} class="mem-card">{it.e}</div>;
          if (i === round.missingIndex) {
            return phase === 'result' ? (
              <div key={i} class="mem-card reveal">{it.e}</div>
            ) : (
              <div key={i} class="mem-card gap">?</div>
            );
          }
          return <div key={i} class="mem-card">{it.e}</div>;
        })}
      </div>
      {(phase === 'ask' || phase === 'result') && (
        <div class="mem-choices">
          {round.choices.map((c, i) => {
            const cls = phase === 'result' ? (c.e === round.missing.e ? ' right' : c.e === chosen ? ' wrong' : '') : '';
            return (
              <button key={c.e} class={'mem-choice' + cls} data-focus data-autofocus={i === 0 ? '' : undefined} onClick={() => answer(c)} aria-label={c.n}>
                {c.e}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
