// Small sounds made in code (no sound files): a meditation bell, a happy
// chime for a right answer, and a soft tone for "try again".

let ctx = null;

function audio() {
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch (e) {
    return null;
  }
}

/** Wake the sound system after the first key press or tap. */
export function unlockAudio() {
  audio();
}

function tone(freq, start, length, volume = 0.2, type = 'sine') {
  const a = audio();
  if (!a) return;
  const t0 = a.currentTime + start;
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(volume, t0 + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + length);
  osc.connect(gain).connect(a.destination);
  osc.start(t0);
  osc.stop(t0 + length + 0.05);
}

/** A singing-bowl style bell that fades slowly. */
export function bell() {
  const f = 392;
  tone(f, 0, 6, 0.25);
  tone(f * 2.76, 0, 3.5, 0.08);
  tone(f * 5.4, 0, 1.8, 0.04);
}

export function chime() {
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.5, 0.18, 'triangle'));
}

export function softNo() {
  tone(330, 0, 0.35, 0.15, 'triangle');
  tone(262, 0.18, 0.45, 0.12, 'triangle');
}

export function tick() {
  tone(880, 0, 0.08, 0.06, 'square');
}

export function unlockFanfare() {
  [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => tone(f, i * 0.11, 0.6, 0.16, 'triangle'));
}
