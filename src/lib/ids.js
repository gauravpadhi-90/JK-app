// Random ids and codes.

const ALPHABET = 'abcdefghijkmnpqrstuvwxyz23456789';

function randomBytes(n) {
  const a = new Uint8Array(n);
  if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(a);
  else for (let i = 0; i < n; i++) a[i] = Math.floor(Math.random() * 256);
  return a;
}

/** A long secret id, e.g. for the family (hard to guess). */
export function secretId(length = 28) {
  return Array.from(randomBytes(length), (b) => ALPHABET[b % ALPHABET.length]).join('');
}

/** A short id for tasks, verses and recordings. */
export function shortId(length = 10) {
  return secretId(length);
}

/** A 6-digit code shown on a TV or new phone to link it. */
export function pairingCode() {
  const b = randomBytes(4);
  const n = ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
  return String(100000 + (n % 900000));
}
