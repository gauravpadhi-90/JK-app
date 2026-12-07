import { useEffect, useRef, useState } from 'preact/hooks';
import { kidSvg, blendFrames, kidLook } from '../lib/kidFigure.js';
import { poseFor, holdFrame, breathFrames } from '../lib/yoga.js';
import { tick } from '../store/api.js';
import { speak, stopSpeaking } from '../lib/speech.js';
import { bell, chime } from '../lib/sound.js';
import { useBack, useAutoFocus } from './focus.js';
import { TopBar } from './screens.jsx';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const IN_MS = 3500;
const OUT_MS = 4000;
const MOVE_MS = 1400;
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
const now = () => (window.performance && performance.now ? performance.now() : Date.now());

/** Roughly how long the voice takes to say a line. */
function talkTime(line) {
  return 900 + String(line).split(/\s+/).filter(Boolean).length * 430;
}

function names(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

/**
 * Today's yoga pose, taught on the TV step by step: for each step the girl on
 * the screen moves into it ("Watch"), arrows show what moved, then the TV waits
 * while she copies it ("Your turn!"). Then she holds the pose and breathes, two
 * times (one-sided poses: once on each side, the second time as a mirror
 * image). When she finishes, the TV ticks her yoga (and her sister's, if they
 * did it together).
 */
export function YogaScreen({ kid, partners = [], taskId = 'yoga', clock, onDone, onBack }) {
  const pose = poseFor(clock.date);
  const look = kidLook(kid);
  const [phase, setPhase] = useState('intro'); // intro | watch | turn | again | hold | rest | done
  const [round, setRound] = useState(0);
  const [stepIdx, setStepIdx] = useState(0);
  const [breath, setBreath] = useState(null);
  const [count, setCount] = useState(0);
  const [group, setGroup] = useState([kid]);
  const run = useRef(0);
  const figRef = useRef(null);
  // The picture is drawn straight into this box (many times a second while she moves).
  const firstSvg = useRef(kidSvg(holdFrame(pose), { ...look, label: pose.name })).current;

  const draw = (frame, opts = {}) => {
    if (figRef.current) figRef.current.innerHTML = kidSvg(frame, { ...look, mirror: !!opts.mirror, prev: opts.prev || null, label: pose.name });
  };

  const animate = (from, to, mirror, ms, alive) =>
    new Promise((resolve) => {
      if (!from) {
        draw(to, { mirror });
        resolve();
        return;
      }
      const start = now();
      let last = -1000;
      const step = () => {
        if (!alive()) return resolve();
        const t = Math.min(1, (now() - start) / ms);
        if (now() - last > 33 || t >= 1) {
          last = now();
          draw(blendFrames(from, to, ease(t)), { mirror });
        }
        if (t < 1) requestAnimationFrame(step);
        else resolve();
      };
      requestAnimationFrame(step);
    });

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
    const steps = pose.steps;
    const bf = breathFrames(pose);
    for (let rd = 0; rd < 2; rd++) {
      const mirror = rd === 1 && pose.sides;
      setRound(rd);
      setBreath(null);
      setCount(0);
      if (rd === 1) {
        const line = pose.sides ? 'Now the other side!' : 'Once more!';
        setPhase('again');
        draw(steps[0].f, { mirror });
        speak(line);
        await sleep(talkTime(line) + 700);
      }
      // Watch, then your turn, for each step.
      for (let i = 0; i < steps.length; i++) {
        if (!alive()) return;
        const st = steps[i];
        setStepIdx(i);
        setPhase('watch');
        speak(st.say);
        const t0 = now();
        if (i > 0) await animate(steps[i - 1].f, st.f, mirror, MOVE_MS, alive);
        else draw(st.f, { mirror });
        if (!alive()) return;
        const left = talkTime(st.say) - (now() - t0);
        if (left > 0) await sleep(left);
        if (!alive()) return;
        setPhase('turn');
        draw(st.f, { mirror, prev: i > 0 ? steps[i - 1].f : null });
        await sleep(rd === 0 ? 3500 : 2600);
      }
      if (!alive()) return;
      // Hold the pose and breathe.
      let current = holdFrame(pose);
      setPhase('hold');
      draw(current, { mirror });
      speak('Hold the pose. Breathe slowly.');
      await sleep(2600);
      for (let b = 1; b <= pose.breaths; b++) {
        if (!alive()) return;
        setCount(b);
        setBreath('in');
        speak(pose.inCue || 'Breathe in');
        if (bf) {
          await Promise.all([animate(current, bf.in, mirror, 1300, alive), sleep(IN_MS)]);
          current = bf.in;
        } else await sleep(IN_MS);
        if (!alive()) return;
        setBreath('out');
        speak(pose.outCue || 'Breathe out');
        if (bf) {
          await Promise.all([animate(current, bf.out, mirror, 1300, alive), sleep(OUT_MS)]);
          current = bf.out;
        } else await sleep(OUT_MS);
      }
      if (!alive()) return;
      setBreath(null);
      if (rd === 0) {
        setPhase('rest');
        bell();
        speak('Relax. Shake your arms and legs.');
        await Promise.all([animate(current, steps[0].f, mirror, 1300, alive), sleep(3200)]);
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

  const running = phase !== 'intro';
  const st = pose.steps[stepIdx];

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
        <div class={'yoga-fig' + (breath ? ' ' + breath : '')} ref={figRef} dangerouslySetInnerHTML={{ __html: firstSvg }} />
        <div class="yoga-side">
          <div class="yoga-name">{pose.name}</div>
          <div class="yoga-sk">{pose.sanskrit}</div>

          {phase === 'intro' && (
            <>
              <div class="yoga-info">
                {pose.steps.length} steps, then {pose.breaths} slow breaths, {pose.sides ? 'on each side' : 'two times'}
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

          {(phase === 'watch' || phase === 'turn') && st && (
            <div class="yoga-steps">
              <div class="yoga-stepn">
                Step {stepIdx + 1} of {pose.steps.length}
              </div>
              <div class="yoga-step on">{st.say}</div>
              <div class={'yoga-badge ' + phase}>{phase === 'turn' ? '🙋 Your turn!' : '👀 Watch'}</div>
            </div>
          )}

          {phase === 'again' && <div class="yoga-big">{pose.sides ? 'Now the other side!' : 'Once more!'}</div>}

          {phase === 'hold' && (
            <div class="yoga-breath">
              <div class={'yoga-ball ' + (breath || '')} />
              <div class="yoga-word">{breath === 'in' ? 'Breathe in…' : breath === 'out' ? 'Breathe out…' : 'Hold the pose'}</div>
              <div class="yoga-count">{count ? `${count} of ${pose.breaths}` : ''}</div>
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
          {(phase === 'watch' || phase === 'turn') && (
            <span class="dots">
              {pose.steps.map((_, k) => (
                <i key={k} class={k < stepIdx ? 'done' : k === stepIdx ? 'on' : ''} />
              ))}
            </span>
          )}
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
