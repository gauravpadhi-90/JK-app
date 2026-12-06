// Memory game logic: "What's missing?"
// The level is how many pictures are shown. Two right answers in a row add
// one picture; two misses in a row take one away (the growth plan's rule).

// Pictures every Android TV since 2018 can draw (Emoji 5 or older).
export const PICTURES = [
  { e: '🍎', n: 'apple' }, { e: '🍌', n: 'banana' }, { e: '🍇', n: 'grapes' }, { e: '🍓', n: 'strawberry' },
  { e: '🥕', n: 'carrot' }, { e: '🌽', n: 'corn' }, { e: '🍉', n: 'watermelon' }, { e: '🍦', n: 'ice cream' },
  { e: '🐶', n: 'dog' }, { e: '🐱', n: 'cat' }, { e: '🐘', n: 'elephant' }, { e: '🦁', n: 'lion' },
  { e: '🐟', n: 'fish' }, { e: '🐢', n: 'turtle' }, { e: '🦆', n: 'duck' }, { e: '🐸', n: 'frog' },
  { e: '🦒', n: 'giraffe' }, { e: '🐮', n: 'cow' }, { e: '🐷', n: 'pig' }, { e: '🐝', n: 'bee' },
  { e: '🦋', n: 'butterfly' }, { e: '🐞', n: 'ladybird' }, { e: '🚗', n: 'car' }, { e: '🚌', n: 'bus' },
  { e: '🚲', n: 'bicycle' }, { e: '✈️', n: 'aeroplane' }, { e: '⚽', n: 'ball' }, { e: '🎈', n: 'balloon' },
  { e: '📚', n: 'books' }, { e: '✏️', n: 'pencil' }, { e: '🎨', n: 'paints' }, { e: '🌸', n: 'flower' },
  { e: '🌞', n: 'sun' }, { e: '🌙', n: 'moon' }, { e: '⭐', n: 'star' }, { e: '☂️', n: 'umbrella' },
  { e: '👟', n: 'shoe' }, { e: '🎩', n: 'hat' }, { e: '🔔', n: 'bell' }, { e: '🥛', n: 'milk' },
  { e: '🍞', n: 'bread' }, { e: '🧀', n: 'cheese' }, { e: '🌳', n: 'tree' }, { e: '🏠', n: 'house' },
  { e: '🎂', n: 'cake' }, { e: '🎁', n: 'present' }, { e: '⏰', n: 'clock' }, { e: '🔑', n: 'key' },
];

export const MIN_LEVEL = 2;
export const MAX_LEVEL = 12;
export const ROUNDS_PER_GAME = 6;

export function clampLevel(n) {
  return Math.max(MIN_LEVEL, Math.min(MAX_LEVEL, Math.round(n || MIN_LEVEL)));
}

/** A small seeded random generator so rounds can be tested. */
export function rng(seed = Date.now()) {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * One round: `level` pictures to look at, one of them goes missing, and
 * four choices (the missing one and three that were never shown).
 */
export function makeRound(level, rand = Math.random) {
  const n = clampLevel(level);
  const picked = shuffle(PICTURES, rand);
  const items = picked.slice(0, n);
  const missingIndex = Math.floor(rand() * n);
  const missing = items[missingIndex];
  const others = picked.slice(n, n + 3);
  const choices = shuffle([missing, ...others], rand);
  return { items, missingIndex, missing, choices };
}

/** Seconds the pictures stay on screen: more pictures, more time; `extra` for a younger child. */
export function lookSeconds(level, extra = 0) {
  const base = 2 + clampLevel(level) * 0.8;
  return Math.round((base + (extra || 0)) * 10) / 10;
}

/** Apply one answer to the level state: {level, right, wrong}. */
export function nextState(state, correct) {
  let { level, right = 0, wrong = 0 } = state;
  level = clampLevel(level);
  if (correct) {
    right += 1;
    wrong = 0;
    if (right >= 2) {
      level = clampLevel(level + 1);
      right = 0;
    }
  } else {
    wrong += 1;
    right = 0;
    if (wrong >= 2) {
      level = clampLevel(level - 1);
      wrong = 0;
    }
  }
  return { level, right, wrong };
}
