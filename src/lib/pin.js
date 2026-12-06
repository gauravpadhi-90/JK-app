// The parents' password (a PIN). Only a salted hash is stored.

import { secretId } from './ids.js';

async function sha256(text) {
  if (window.crypto && window.crypto.subtle) {
    const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback when the page is not on https (only during development).
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return 'f' + (h >>> 0).toString(16);
}

export async function makePin(pin) {
  const salt = secretId(16);
  return { salt, hash: await sha256(`${salt}:${pin}`) };
}

export async function checkPin(stored, pin) {
  if (!stored || !stored.hash) return false;
  return (await sha256(`${stored.salt}:${pin}`)) === stored.hash;
}
