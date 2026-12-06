// After the parents' password is entered, it stays unlocked for a few minutes.
const KEY = 'jk-pin-until';

export function pinUnlocked() {
  try {
    return Number(sessionStorage.getItem(KEY) || 0) > Date.now();
  } catch (e) {
    return false;
  }
}

export function unlockFor(minutes = 10) {
  try {
    sessionStorage.setItem(KEY, String(Date.now() + minutes * 60000));
  } catch (e) {
    /* ignore */
  }
}

export function lockNow() {
  try {
    sessionStorage.removeItem(KEY);
  } catch (e) {
    /* ignore */
  }
}
