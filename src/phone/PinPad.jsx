import { useEffect, useState } from 'preact/hooks';
import { verifyPin } from '../store/api.js';
import { unlockFor } from '../lib/pinSession.js';
import { Sheet } from './ui.jsx';

/** Keypad for the parents' password. Calls onDone(pin) when `length` digits are in. */
export function PinPad({ length = 4, onDone, error, busy }) {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);

  useEffect(() => {
    if (error) {
      setShake(true);
      setPin('');
      const t = setTimeout(() => setShake(false), 400);
      return () => clearTimeout(t);
    }
  }, [error]);

  const press = (d) => {
    if (busy) return;
    if (d === 'del') return setPin((p) => p.slice(0, -1));
    setPin((p) => {
      if (p.length >= length) return p;
      const next = p + d;
      if (next.length === length) {
        setTimeout(() => {
          setPin('');
          onDone(next);
        }, 120);
      }
      return next;
    });
  };

  useEffect(() => {
    const onKey = (e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div class={shake ? 'shake' : ''}>
      <div class="pin-dots">
        {Array.from({ length }, (_, i) => (
          <i key={i} class={i < pin.length ? 'on' : ''} />
        ))}
      </div>
      <div class="pin-error">{error || ''}</div>
      <div class="pin-pad">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} onClick={() => press(d)}>
            {d}
          </button>
        ))}
        <span />
        <button onClick={() => press('0')}>0</button>
        <button onClick={() => press('del')} aria-label="Delete">
          ⌫
        </button>
      </div>
    </div>
  );
}

/** Asks for the parents' password; unlocks for 10 minutes when right. */
export function PinGate({ family, title = "Parents' password", note, onUnlock, onCancel }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const length = family?.pin?.length || 4;
  return (
    <Sheet title={title} onClose={onCancel}>
      {note && <p class="muted" style={{ marginTop: '0px' }}>{note}</p>}
      <PinPad
        length={length}
        busy={busy}
        error={error}
        onDone={async (pin) => {
          setBusy(true);
          const ok = await verifyPin(family, pin);
          setBusy(false);
          if (ok) {
            unlockFor(10);
            onUnlock();
          } else {
            setError('That is not the password. Try again.');
            setTimeout(() => setError(''), 1600);
          }
        }}
      />
    </Sheet>
  );
}
