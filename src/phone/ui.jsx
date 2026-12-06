import { useEffect, useState } from 'preact/hooks';

export function Avatar({ kid, size = 48 }) {
  return (
    <div class="avatar" style={{ background: (kid?.color || '#ccc') + '22', width: `${size}px`, height: `${size}px`, fontSize: `${size * 0.55}px` }}>
      {kid?.emoji || '🙂'}
    </div>
  );
}

export function KidSwitch({ kids, value, onChange }) {
  return (
    <div class="seg" role="tablist">
      {(kids || []).map((k) => (
        <button
          key={k.id}
          class={value === k.id ? 'on' : ''}
          role="tab"
          aria-selected={value === k.id}
          onClick={() => onChange(k.id)}
          style={value === k.id ? { color: k.color } : null}
        >
          {k.emoji} {k.name}
        </button>
      ))}
    </div>
  );
}

export function Sheet({ title, onClose, children }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div class="sheet-back" onClick={(e) => e.target === e.currentTarget && onClose && onClose()}>
      <div class="sheet" role="dialog" aria-label={title}>
        <div class="row">
          <h2 class="grow">{title}</h2>
          {onClose && (
            <button class="btn small ghost" onClick={onClose} aria-label="Close">
              Close
            </button>
          )}
        </div>
        {children}
      </div>
    </div>
  );
}

let toastSetter = null;
export function toast(text) {
  if (toastSetter) toastSetter({ text, at: Date.now() });
}

export function ToastHost() {
  const [t, setT] = useState(null);
  useEffect(() => {
    toastSetter = setT;
    return () => (toastSetter = null);
  }, []);
  useEffect(() => {
    if (!t) return;
    const id = setTimeout(() => setT(null), 2600);
    return () => clearTimeout(id);
  }, [t]);
  return t ? <div class="toast">{t.text}</div> : null;
}

export function Days({ value, onChange }) {
  const names = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const set = new Set(value || []);
  return (
    <div class="days">
      {names.map((n, i) => (
        <button
          key={i}
          type="button"
          class={set.has(i) ? 'on' : ''}
          onClick={() => {
            const next = new Set(set);
            next.has(i) ? next.delete(i) : next.add(i);
            onChange([...next].sort());
          }}
        >
          {n}
        </button>
      ))}
    </div>
  );
}

export const EMOJI_CHOICES = ['🦋', '🐰', '🌸', '🦄', '🐼', '🐱', '🦊', '🐯', '🐬', '⭐', '🌈', '🍓', '🧘', '📝', '🌳', '🎤', '🎉', '🎨', '📚', '🧹', '🦷', '🛁', '🥛', '🍎', '🚲', '⚽', '🎹', '🙏'];

export function EmojiPick({ value, onChange, choices = EMOJI_CHOICES }) {
  return (
    <div class="emoji-pick">
      {choices.map((e) => (
        <button key={e} type="button" class={value === e ? 'on' : ''} onClick={() => onChange(e)}>
          {e}
        </button>
      ))}
    </div>
  );
}

export function Loading({ text = 'Loading…' }) {
  return (
    <div class="phone" style={{ paddingTop: '80px', textAlign: 'center' }}>
      <div style={{ fontSize: '40px' }}>🦋 🐰</div>
      <p class="muted">{text}</p>
    </div>
  );
}
