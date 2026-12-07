import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { getDevice, onDeviceChange, watchFamily, watchDay, watchShlokas, watchRemote, addAppSeconds, noteDevice, forgetDevice, setDevice } from '../store/api.js';
import { useWatch, useClock, usePrevious } from '../shared/hooks.js';
import { kidById, unlockState, appSecondsLeft, isNight, tasksFor, isTicked } from '../lib/plan.js';
import { unlockAudio, unlockFanfare } from '../lib/sound.js';
import { act, keyToAction, setFocusRoot, ensureFocus, useBack } from './focus.js';
import { Pair, Pick, Locked, Home, Rest, Celebrate } from './screens.jsx';
import { ShlokaScreen } from './Shloka.jsx';
import { MemoryGame } from './Memory.jsx';
import { Meditation, Chanting } from './Practice.jsx';
import { YogaScreen } from './Yoga.jsx';
import { errorHint } from '../lib/errors.js';

const W = 1280;
const H = 720;

/** The girls' TV app. `embedded` = drawn inside another page (the preview). */
export function TvApp({ embedded = false }) {
  const [device, setDev] = useState(getDevice());
  const viewport = useRef(null);
  const stage = useRef(null);
  const [scale, setScale] = useState(1);

  useEffect(() => onDeviceChange(setDev), []);

  useLayoutEffect(() => {
    const el = viewport.current;
    const fit = () => {
      const w = embedded ? el.clientWidth : window.innerWidth;
      const h = embedded ? el.clientHeight : window.innerHeight;
      setScale(Math.max(0.1, Math.min(w / W, h / H)));
    };
    fit();
    let ro = null;
    if (embedded && window.ResizeObserver) {
      ro = new ResizeObserver(fit);
      ro.observe(el);
    } else window.addEventListener('resize', fit);
    return () => (ro ? ro.disconnect() : window.removeEventListener('resize', fit));
  }, [embedded]);

  useEffect(() => {
    setFocusRoot(stage.current);
    if (!embedded) {
      document.documentElement.classList.add('tv-html');
      document.body.classList.add('tv-body');
    }
  }, []);

  // Keys from the TV remote (or a keyboard).
  useEffect(() => {
    const onKey = (e) => {
      if (embedded) {
        const a = document.activeElement;
        const inside = a && stage.current && stage.current.contains(a);
        if (!inside && a !== document.body) return;
        if (!inside && !stage.current.dataset.active) return;
      }
      const action = keyToAction(e);
      if (!action) return;
      e.preventDefault();
      unlockAudio();
      act(action, () => window.dispatchEvent(new CustomEvent('tv-home')));
    };
    window.addEventListener('keydown', onKey);
    // The Android app calls this when the remote's Back button is pressed.
    window.__tvBack = () => act('back');
    return () => window.removeEventListener('keydown', onKey);
  }, [embedded]);

  return (
    <div class={'tv-viewport' + (embedded ? ' embedded' : '')} ref={viewport}>
      <div
        class="tv-stage"
        ref={stage}
        style={{ transform: `scale(${scale})` }}
        onPointerDown={() => {
          unlockAudio();
          if (stage.current) stage.current.dataset.active = '1';
        }}
      >
        {device.familyId ? <Linked key={device.familyId} /> : <Pair />}
      </div>
    </div>
  );
}

const ACTIVE_SCREENS = ['kid', 'shloka', 'memory', 'meditation', 'chanting'];

function Linked() {
  const clock = useClock();
  const [family, familyError] = useWatch((cb, err) => watchFamily(cb, err), []);
  const [day] = useWatch((cb, err) => watchDay(clock.date, cb, err), [clock.date]);
  const [shlokas] = useWatch((cb, err) => watchShlokas(cb, err), []);
  const [kidId, setKidId] = useState(null);
  const [screen, setScreen] = useState('pick');
  const [celebrate, setCelebrate] = useState(false);

  const goPick = () => {
    setScreen('pick');
    setKidId(null);
  };

  useEffect(() => {
    if (getDevice().kind !== 'tv' && !getDevice().name) setDevice({ kind: 'tv', name: 'TV' });
    noteDevice().catch(() => {});
    const onHome = () => goPick();
    window.addEventListener('tv-home', onHome);
    let stop = null;
    watchRemote((key) => act(key, goPick)).then((s) => (stop = s)).catch(() => {});
    return () => {
      window.removeEventListener('tv-home', onHome);
      stop && stop();
    };
  }, []);

  const kid = family ? kidById(family, kidId) : null;
  const lock = kid ? unlockState(family, day, kid.id, clock.date) : null;
  const left = kid ? appSecondsLeft(family, day, kid.id) : 0;
  const night = family ? isNight(family.settings, clock.date, clock.minutes) : false;
  const prevUnlocked = usePrevious(lock ? lock.unlocked : null);
  const prevKid = usePrevious(kidId);

  // Celebrate when the last task is ticked while she waits.
  useEffect(() => {
    if (kid && prevKid === kidId && prevUnlocked === false && lock && lock.unlocked) {
      unlockFanfare();
      setCelebrate(true);
      const t = setTimeout(() => {
        setCelebrate(false);
        setTimeout(() => ensureFocus(true), 50);
      }, 3500);
      return () => clearTimeout(t);
    }
  }, [lock && lock.unlocked, kidId]);

  // Count TV-app time while a girl's open screen is showing.
  const live = useRef({});
  live.current = { kid, lock, left, night, screen, date: clock.date };
  useEffect(() => {
    const STEP = 15;
    const t = setInterval(() => {
      const s = live.current;
      if (!s.kid || !s.lock || !s.lock.unlocked || s.left <= 0 || s.night) return;
      if (!ACTIVE_SCREENS.includes(s.screen)) return;
      if (document.visibilityState && document.visibilityState !== 'visible') return;
      addAppSeconds(s.date, s.kid.id, STEP).catch(() => {});
    }, STEP * 1000);
    return () => clearInterval(t);
  }, []);

  if (familyError) return <Message title="Can't reach the family's data" text={errorHint(familyError)} />;
  if (family === undefined) return <Message title="Loading…" text="" />;
  if (family === null) return <Lost />;
  if (night) return <Rest kind="night" />;

  if (screen === 'pick' || !kid) {
    const statusOf = (k) => {
      const l = unlockState(family, day, k.id, clock.date);
      const secs = appSecondsLeft(family, day, k.id);
      if (!l.unlocked) return `🔒 ${l.missing.length} task${l.missing.length > 1 ? 's' : ''} first`;
      if (secs <= 0) return '🌙 Done for today';
      return `📺 ${Math.round(secs / 60)} min left`;
    };
    return (
      <Pick
        family={family}
        day={day}
        clock={clock}
        statusOf={statusOf}
        onPick={(id) => {
          setKidId(id);
          setScreen('kid');
        }}
      />
    );
  }

  // Today's yoga pose on the TV (one of the things that open it). Kept in
  // one place so it carries on while the TV opens at the end.
  if (screen === 'yoga') {
    const yogaTask = tasksFor(family, kid.id, clock.date).find((t) => t.tv === 'yoga');
    const partners = yogaTask
      ? (family.kids || []).filter(
          (k) => k.id !== kid.id && tasksFor(family, k.id, clock.date).some((t) => t.id === yogaTask.id) && !isTicked(day, k.id, yogaTask.id)
        )
      : [];
    return (
      <>
        <YogaScreen
          key={'yoga-' + kid.id}
          kid={kid}
          partners={partners}
          taskId={yogaTask ? yogaTask.id : 'yoga'}
          clock={clock}
          onDone={() => setScreen('kid')}
          onBack={() => setScreen('kid')}
        />
        {celebrate && <Celebrate kid={kid} />}
      </>
    );
  }

  if (!lock.unlocked) {
    return <Locked key={kid.id} kid={kid} tasks={lock.required} day={day} clock={clock} onBack={goPick} onYoga={() => setScreen('yoga')} />;
  }
  if (left <= 0) return <Rest kind="timeup" kid={kid} onBack={goPick} />;

  const minutesLeft = Math.max(1, Math.round(left / 60));
  const backHome = () => setScreen('kid');

  return (
    <>
      {screen === 'kid' && (
        <Home
          kid={kid}
          family={family}
          day={day}
          shlokas={shlokas || []}
          clock={clock}
          minutesLeft={minutesLeft}
          yogaTask={tasksFor(family, kid.id, clock.date).find((t) => t.tv === 'yoga') || null}
          onOpen={setScreen}
          onBack={goPick}
        />
      )}
      {screen === 'shloka' && <ShlokaScreen kid={kid} shlokas={shlokas || []} clock={clock} onBack={backHome} />}
      {screen === 'memory' && <MemoryGame kid={kid} family={family} day={day} clock={clock} onBack={backHome} />}
      {screen === 'meditation' && <Meditation kid={kid} clock={clock} onBack={backHome} />}
      {screen === 'chanting' && <Chanting kid={kid} shlokas={shlokas || []} clock={clock} onBack={backHome} />}
      {celebrate && <Celebrate kid={kid} />}
    </>
  );
}

function Message({ title, text }) {
  return (
    <div class="tv-screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <div style={{ fontSize: '100px' }}>🦋 🐰</div>
      <h1 class="tv-h1">{title}</h1>
      {text && <p class="tv-sub">{text}</p>}
    </div>
  );
}

function Lost() {
  useBack(null);
  return (
    <div class="tv-screen" style={{ justifyContent: 'center', alignItems: 'center' }}>
      <h1 class="tv-h1">This TV's family was not found</h1>
      <p class="tv-sub">Link it again with a code from a grown-up's phone.</p>
      <div class="tv-row" style={{ marginTop: '30px' }}>
        <button class="tv-btn" data-focus data-autofocus onClick={() => forgetDevice()}>
          Show a new code
        </button>
      </div>
    </div>
  );
}

