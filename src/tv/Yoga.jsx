import { useEffect, useRef, useState } from 'preact/hooks';
import { figureSvg, poseFor } from '../lib/yoga.js';
import { tick } from '../store/api.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { bell, chime } from '../lib/sound.js';
import { useBack, useAutoFocus } from './focus.js';
import { TopBar } from './screens.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IN_MS = 3500;
const OUT_MS = 4000;

/** Roughly how long the voice takes to say a line. */
function talkTime(line) {
  return 900 + String(line).split(/\s+/).filter(Boolean).length * 430;
}

/** A darker shade of a colour, for the arm and leg at the back. */
export function shade(hex, amount = 0.38) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#6b4b3a';
  const n = parseInt(m[1], 16);
  const ch = (v) => Math.round(v * (1 - amount)).toString(16).padStart(2, '0');
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

export function poseFigure(pose, kid, { mirror = false, breath = null } = {}) {
  const f = pose.alt && breath === 'out' ? pose.alt : pose.fig;
  return figureSvg(f, { color: kid.color, back: shade(kid.color), mirror, label: pose.name });
}

function names(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

/**
 * Today's yoga pose, guided on the TV: the steps, then slow breaths while she
 * holds it, two times (each side for one-sided poses). When she finishes, the
 * TV ticks her yoga (and her sister's, if they did it together).
 */
export function YogaScreen({ kid, partners = [], taskId = 'yoga', clock, onDone, onBack }) {
  const pose = poseFor(clock.date);
  const [phase, setPhase] = useState('intro'); // intro | steps | hold | rest | done
  const [round, setRound] = useState(0);
  const [stepIdx, setStepIdx] = useState(-1);
  const [breath, setBreath] = useState(null);
  const [count, setCount] = useState(0);
  const [group, setGroup] = useState([kid]);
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
  useAutoFocus([phase === 'intro' ? 'intro' : 'run']);

  useEffect(() => {
    speak(`Hi ${kid.name}! Today's yoga pose is ${pose.name}. Press OK to start.`);
  }, []);

  const start = async (together) => {
    stop();
    const id = run.current;
    const alive = () => id === run.current;
    const kids = together ? [kid, ...partners] : [kid];
    setGroup(kids);
    for (let rd = 0; rd < 2; rd++) {
      setRound(rd);
      setBreath(null);
      setCount(0);
      setPhase('steps');
      if (rd === 0) {
        for (let i = 0; i < pose.steps.length; i++) {
          if (!alive()) return;
          setStepIdx(i);
          speak(pose.steps[i]);
          await sleep(talkTime(pose.steps[i]) + 1300);
        }
      } else {
        const line = pose.sides ? 'Now the other side!' : 'Once more! Get into the pose again.';
        setStepIdx(-1);
        speak(line);
        await sleep(talkTime(line) + 2600);
      }
      if (!alive()) return;
      setPhase('hold');
      speak('Hold the pose. Breathe slowly.');
      await sleep(2600);
      for (let b = 1; b <= pose.breaths; b++) {
        if (!alive()) return;
        setCount(b);
        setBreath('in');
        speak(pose.inCue || 'Breathe in');
        await sleep(IN_MS);
        if (!alive()) return;
        setBreath('out');
        speak(pose.outCue || 'Breathe out');
        await sleep(OUT_MS);
      }
      if (!alive()) return;
      setBreath(null);
      if (rd === 0) {
        setPhase('rest');
        bell();
        speak('Relax. Shake your arms and legs.');
        await sleep(3200);
      }
    }
    if (!alive()) return;
    setPhase('done');
    chime();
    const well = `Well done, ${names(kids.map((k) => k.name))}! Yoga is done.`;
    speak(well);
    await sleep(talkTime(well));
    if (!alive()) return;
    await Promise.all(kids.map((k) => tick(clock.date, k.id, taskId, true, { pose: pose.id, tv: true }).catch(() => {})));
    await sleep(1800);
    if (alive()) onDone();
  };

  const mirror = round === 1 && pose.sides;
  const svg = poseFigure(pose, kid, { mirror, breath });
  const running = phase !== 'intro';

  return (
    <div class="tv-screen yoga">
      <TopBar
        kid={kid}
        right={
          <div class="tv-pill">
            🧘 Yoga pose of the day{group.length > 1 ? ` · with ${names(group.slice(1).map((k) => k.name))}` : ''}
          </div>
        }
      />
      <div class="yoga-main">
        <div class={'yoga-fig' + (breath ? ' ' + breath : '')} dangerouslySetInnerHTML={{ __html: svg }} />
        <div class="yoga-side">
          <div class="yoga-name">{pose.name}</div>
          <div class="yoga-sk">{pose.sanskrit}</div>

          {phase === 'intro' && (
            <>
              <div class="yoga-info">
                {pose.breaths} slow breaths, {pose.sides ? 'on each side' : 'two times'}
              </div>
              <div class="tv-row" style={{ justifyContent: 'flex-start', marginTop: '26px' }}>
                <button class="tv-btn" data-focus data-autofocus onClick={() => start(false)}>
                  ▶ Start
                </button>
                {partners.length > 0 && (
                  <button class="tv-btn soft" data-focus onClick={() => start(true)}>
                    👭 With {names(partners.map((k) => k.name))}
                  </button>
                )}
              </div>
            </>
          )}

          {phase === 'steps' && (
            <div class="yoga-steps">
              {stepIdx === -1 ? (
                <div class="yoga-step on">{pose.sides ? 'Now the other side!' : 'Once more!'}</div>
              ) : (
                pose.steps.map((s, i) => (
                  <div key={i} class={'yoga-step' + (i === stepIdx ? ' on' : i < stepIdx ? ' past' : '')}>
                    {s}
                  </div>
                ))
              )}
            </div>
          )}

          {phase === 'hold' && (
            <div class="yoga-breath">
              <div class={'yoga-ball ' + (breath || '')} />
              <div class="yoga-word">{breath === 'in' ? 'Breathe in…' : breath === 'out' ? 'Breathe out…' : 'Hold the pose'}</div>
              <div class="yoga-count">
                {count ? `${count} of ${pose.breaths}` : ''}
              </div>
            </div>
          )}

          {phase === 'rest' && <div class="yoga-big">😊 Relax</div>}
          {phase === 'done' && <div class="yoga-big">🌟 Well done!</div>}
        </div>
      </div>
      <div class="yoga-foot">
        <div class="yoga-rounds">
          {[0, 1].map((i) => (
            <span key={i} class={running && (i < round || (i === round && phase === 'done')) ? 'done' : running && i === round ? 'on' : ''}>
              {pose.sides ? (i === 0 ? 'Side 1' : 'Side 2') : i === 0 ? 'Time 1' : 'Time 2'}
            </span>
          ))}
        </div>
        <button
          class="tv-btn soft"
          data-focus
          data-autofocus={running ? '' : undefined}
          onClick={() => {
            stop();
            onBack();
          }}
        >
          {running ? '■ Stop' : '↩ Back'}
        </button>
      </div>
    </div>
  );
}
