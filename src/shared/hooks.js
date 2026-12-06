import { useEffect, useRef, useState } from 'preact/hooks';
import { todayKey, nowMinutes } from '../lib/dates.js';

/**
 * Subscribe to live data. `watch(cb, onError)` returns (a promise of) an
 * unsubscribe function. Returns [value, error]; value is undefined while loading.
 */
export function useWatch(watch, deps = []) {
  const [value, setValue] = useState(undefined);
  const [error, setError] = useState(null);
  useEffect(() => {
    let stop = null;
    let alive = true;
    setValue(undefined);
    setError(null);
    Promise.resolve()
      .then(() => watch((v) => alive && setValue(v), (e) => alive && setError(e)))
      .then((s) => {
        if (alive) stop = s;
        else if (typeof s === 'function') s();
      })
      .catch((e) => alive && setError(e));
    return () => {
      alive = false;
      if (typeof stop === 'function') stop();
    };
  }, deps);
  return [value, error];
}

/** Today's date and the time in India, refreshed every 20 seconds. */
export function useClock() {
  const [now, setNow] = useState(() => ({ date: todayKey(), minutes: nowMinutes(), ms: Date.now() }));
  useEffect(() => {
    const t = setInterval(() => setNow({ date: todayKey(), minutes: nowMinutes(), ms: Date.now() }), 20000);
    return () => clearInterval(t);
  }, []);
  return now;
}

/** The previous value of something (to notice changes). */
export function usePrevious(value) {
  const ref = useRef();
  useEffect(() => {
    ref.current = value;
  }, [value]);
  return ref.current;
}
