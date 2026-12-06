// After the parents' password is entered, it stays unlocked for a few minutes.
const KEY = 'jk-pin-until';
let memoryUntil = 0;

export function pinUnlocked() {
  let until = memoryUntil;
  try {
    until = Math.max(until, Number(sessionStorage.getItem(KEY) || 0));
  } catch (e) {
    /* storage blocked */
  }
  return until > Date.now();
}

export function unlockFor(minutes = 10) {
  memoryUntil = Date.now() + minutes * 60000;
  try {
    sessionStorage.setItem(KEY, String(memoryUntil));
  } catch (e) {
    /* ignore */
  }
}

export function lockNow() {
  memoryUntil = 0;
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {
    /* ignore */
  }
}
