import { useEffect, useState } from 'preact/hooks';
import { sendRemote } from '../store/api.js';
import { PinGate } from './PinPad.jsx';

const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', Escape: 'back', Backspace: 'back' };

/**
 * The girls' remote for the TV app. It plays no sound or video. Leaving it
 * needs the parents' password, so the girls cannot reach the grown-ups' app.
 */
export function Remote({ family, onExit }) {
  const [hit, setHit] = useState(null);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState('');

  const press = async (key) => {
    setHit(key);
    setTimeout(() => setHit((h) => (h === key ? null : h)), 160);
    try {
      if (navigator.vibrate) navigator.vibrate(15);
    } catch (e) {
      /* no vibration */
    }
    try {
      await sendRemote(key);
      setError('');
    } catch (e) {
      setError('Not sent. Check the internet.');
    }
  };

  useEffect(() => {
    const onKey = (e) => {
      const k = KEYMAP[e.key];
      if (k && !asking) {
        e.preventDefault();
        press(k);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const btn = (key, cls, label, aria) => (
    <button class={cls + (hit === key ? ' hit' : '')} aria-label={aria} onPointerDown={(e) => { e.preventDefault(); press(key); }}>
      {label}
    </button>
  );

  return (
    <div class="remote">
      <div class="r-top">
        <div class="r-title">🎮 TV remote</div>
        <button onClick={() => setAsking(true)}>Grown-ups: exit</button>
      </div>
      <p class="r-hint">{error || 'Moves around the girls’ app on the TV'}</p>
      <div class="dpad">
        {btn('up', 'up', '▲', 'Up')}
        {btn('left', 'left', '◀', 'Left')}
        {btn('ok', 'ok', 'OK', 'OK')}
        {btn('right', 'right', '▶', 'Right')}
        {btn('down', 'down', '▼', 'Down')}
      </div>
      <div class="r-bottom">
        {btn('back', '', '↩ Back', 'Back')}
        {btn('home', '', '⌂ Home', 'Home')}
      </div>
      {asking && (
        <PinGate
          family={family}
          title="Leave the remote"
          note="Only grown-ups can leave the remote."
          onCancel={() => setAsking(false)}
          onUnlock={() => {
            setAsking(false);
            onExit();
          }}
        />
      )}
    </div>
  );
}
