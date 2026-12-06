// Speaking to the girls in English. On the TV box the Android app gives us
// the phone-quality Android voice (window.AndroidTTS); in a browser we use
// the browser's own voice.

let chosen = null;

function pickVoice() {
  try {
    const voices = window.speechSynthesis ? window.speechSynthesis.getVoices() : [];
    chosen =
      voices.find((v) => /en[-_]IN/i.test(v.lang)) ||
      voices.find((v) => /en[-_]GB/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null;
  } catch (e) {
    chosen = null;
  }
}

try {
  if (window.speechSynthesis) {
    pickVoice();
    window.speechSynthesis.onvoiceschanged = pickVoice;
  }
} catch (e) {
  /* no voice */
}

export function speak(text) {
  if (!text) return;
  try {
    if (window.AndroidTTS && typeof window.AndroidTTS.speak === 'function') {
      window.AndroidTTS.speak(String(text));
      return;
    }
    const s = window.speechSynthesis;
    if (!s) return;
    s.cancel();
    const u = new SpeechSynthesisUtterance(String(text));
    if (chosen) u.voice = chosen;
    u.lang = chosen ? chosen.lang : 'en-IN';
    u.rate = 0.92;
    u.pitch = 1.08;
    s.speak(u);
  } catch (e) {
    /* speaking is a nice extra; never break the app over it */
  }
}

export function stopSpeaking() {
  try {
    if (window.AndroidTTS && typeof window.AndroidTTS.stop === 'function') window.AndroidTTS.stop();
    else if (window.speechSynthesis) window.speechSynthesis.cancel();
  } catch (e) {
    /* ignore */
  }
}
