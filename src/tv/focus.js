// Moving around the TV app with the arrow keys of the TV remote (or the phone
// remote). Anything with a data-focus attribute can be reached; OK presses it.

import { useEffect, useRef } from 'preact/hooks';

let root = null;
let backRef = null;
let interceptor = null;

export function setFocusRoot(el) {
  root = el;
}

function focusables() {
  if (!root) return [];
  return Array.from(root.querySelectorAll('[data-focus]')).filter((el) => !el.disabled && el.offsetParent !== null);
}

/** Put the focus on the screen's default button if nothing sensible has it. */
export function ensureFocus(force = false) {
  const list = focusables();
  if (!list.length) return;
  const active = document.activeElement;
  if (!force && active && list.includes(active)) return;
  const preferred = list.find((el) => el.hasAttribute('data-autofocus')) || list[0];
  try {
    preferred.focus({ preventScroll: true });
  } catch (e) {
    preferred.focus();
  }
}

function centre(r) {
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

function move(dir) {
  const list = focusables();
  if (!list.length) return;
  const active = document.activeElement;
  if (!active || !list.includes(active)) return ensureFocus(true);
  const a = centre(active.getBoundingClientRect());
  let best = null;
  let bestScore = Infinity;
  for (const el of list) {
    if (el === active) continue;
    const c = centre(el.getBoundingClientRect());
    const dx = c.x - a.x;
    const dy = c.y - a.y;
    let main;
    let side;
    if (dir === 'right') [main, side] = [dx, dy];
    else if (dir === 'left') [main, side] = [-dx, dy];
    else if (dir === 'down') [main, side] = [dy, dx];
    else [main, side] = [-dy, dx];
    if (main <= 4) continue;
    const score = main + Math.abs(side) * 2.2;
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }
  if (best) {
    try {
      best.focus({ preventScroll: true });
    } catch (e) {
      best.focus();
    }
  }
}

/**
 * Handle one action: up, down, left, right, ok, back or home.
 * For back, returns false when this screen has no back (the TV app may close).
 */
export function act(action, onHome) {
  if (interceptor && interceptor(action) === true) return true;
  if (action === 'back') {
    if (backRef && backRef.current) {
      backRef.current();
      return true;
    }
    return false;
  }
  if (action === 'home') {
    onHome && onHome();
    return true;
  }
  if (action === 'ok') {
    const list = focusables();
    const active = document.activeElement;
    if (active && list.includes(active)) active.click();
    else ensureFocus(true);
    return true;
  }
  move(action);
  return true;
}

/** What Back does on this screen. */
export function useBack(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    backRef = ref;
    return () => {
      if (backRef === ref) backRef = null;
    };
  }, []);
}

/** Let a screen see actions first (return true to stop them). */
export function useIntercept(fn) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const h = (a) => ref.current && ref.current(a);
    interceptor = h;
    return () => {
      if (interceptor === h) interceptor = null;
    };
  }, []);
}

/** Focus the default button when a screen opens. */
export function useAutoFocus(deps = []) {
  useEffect(() => {
    const t = setTimeout(() => ensureFocus(true), 30);
    return () => clearTimeout(t);
  }, deps);
}

const KEYS = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Enter: 'ok',
  NumpadEnter: 'ok',
  ' ': 'ok',
  Escape: 'back',
  Backspace: 'back',
  BrowserBack: 'back',
  GoBack: 'back',
  Home: 'home',
};

export function keyToAction(e) {
  if (KEYS[e.key]) return KEYS[e.key];
  // Older TV boxes send key codes only.
  switch (e.keyCode) {
    case 37: return 'left';
    case 38: return 'up';
    case 39: return 'right';
    case 40: return 'down';
    case 13: case 23: return 'ok';
    case 4: case 8: case 27: return 'back';
    default: return null;
  }
}
