import { useEffect, useState } from 'preact/hooks';
import { createFamily, startPairing, isPreviewData } from '../store/api.js';
import { DEFAULT_KIDS } from '../lib/plan.js';
import { PinPad } from './PinPad.jsx';
import { errorHint } from '../lib/errors.js';

export function Welcome() {
  const [mode, setMode] = useState(null);
  return (
    <div class="phone welcome">
      <div class="hero">
        <div class="faces">🦋🐰</div>
        <h1>J &amp; K</h1>
        <p class="muted" style={{ margin: '0px' }}>Jaisvi and Kayra's growth app</p>
      </div>
      {isPreviewData() && (
        <div class="preview-note">Preview: everything you enter stays in this browser only.</div>
      )}
      {!mode && (
        <>
          <div class="card">
            <h2>First phone in the family</h2>
            <p class="muted" style={{ marginTop: '0px' }}>Set up the girls' profiles and the parents' password.</p>
            <button class="btn primary block" onClick={() => setMode('create')}>
              Start our family
            </button>
          </div>
          <div class="card">
            <h2>Join from another phone</h2>
            <p class="muted" style={{ marginTop: '0px' }}>This phone shows a code. Type it on a phone that already has the app.</p>
            <button class="btn block" onClick={() => setMode('join')}>
              Join with a code
            </button>
          </div>
        </>
      )}
      {mode === 'create' && <CreateFamily onBack={() => setMode(null)} />}
      {mode === 'join' && <JoinFamily onBack={() => setMode(null)} />}
    </div>
  );
}

function CreateFamily({ onBack }) {
  const [step, setStep] = useState(1);
  const [name, setName] = useState('');
  const [kids, setKids] = useState(DEFAULT_KIDS.map((k) => ({ ...k })));
  const [pin, setPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  if (step === 1) {
    return (
      <div class="card">
        <h2>Who are you?</h2>
        <label class="field">
          <span>Your name on this phone (shown when you tick a task)</span>
          <input type="text" value={name} placeholder="e.g. Papa, Mummy, Dadi" onInput={(e) => setName(e.currentTarget.value)} />
        </label>
        {kids.map((k, i) => (
          <label class="field" key={k.id}>
            <span>
              {k.emoji} Girl {i + 1}
            </span>
            <input
              type="text"
              value={k.name}
              onInput={(e) => {
                const next = kids.slice();
                next[i] = { ...k, name: e.currentTarget.value };
                setKids(next);
              }}
            />
          </label>
        ))}
        <div class="row end">
          <button class="btn ghost" onClick={onBack}>
            Back
          </button>
          <button class="btn primary" disabled={!name.trim() || kids.some((k) => !k.name.trim())} onClick={() => setStep(2)}>
            Next
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="card">
      <h2>{step === 2 ? "Choose the parents' password" : 'Type it again'}</h2>
      <p class="muted" style={{ marginTop: '0px' }}>
        4 numbers. It opens Settings, the girls' sound on a phone, and the Remote's exit. Keep it from the girls.
      </p>
      <PinPad
        length={4}
        busy={busy}
        error={pinError}
        onDone={async (p) => {
          if (step === 2) {
            setPin(p);
            setStep(3);
            return;
          }
          if (p !== pin) {
            setPinError('The two did not match. Start again.');
            setTimeout(() => setPinError(''), 1600);
            setStep(2);
            return;
          }
          setBusy(true);
          try {
            await createFamily({ deviceName: name.trim(), pin: p, kids: kids.map((k) => ({ ...k, name: k.name.trim() })) });
          } catch (e) {
            setError(`Could not create the family. ${errorHint(e)}`);
            setBusy(false);
          }
        }}
      />
      {error && <p class="pin-error">{error}</p>}
      <div class="row end" style={{ marginTop: '10px' }}>
        <button class="btn ghost" onClick={() => setStep(1)}>
          Back
        </button>
      </div>
    </div>
  );
}

function JoinFamily({ onBack }) {
  const [name, setName] = useState('');
  const [pairing, setPairing] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => () => pairing && pairing.stop(), [pairing]);

  if (!pairing) {
    return (
      <div class="card">
        <h2>Join the family</h2>
        <label class="field">
          <span>Your name on this phone</span>
          <input type="text" value={name} placeholder="e.g. Mummy, Dadu" onInput={(e) => setName(e.currentTarget.value)} />
        </label>
        {error && <p class="pin-error">{error}</p>}
        <div class="row end">
          <button class="btn ghost" onClick={onBack}>
            Back
          </button>
          <button
            class="btn primary"
            disabled={!name.trim()}
            onClick={async () => {
              try {
                setPairing(await startPairing('phone', name.trim()));
              } catch (e) {
                setError(`Could not get a code. ${errorHint(e)}`);
              }
            }}
          >
            Show my code
          </button>
        </div>
      </div>
    );
  }

  return (
    <div class="card">
      <h2>Your code</h2>
      <div class="code-big">{pairing.code}</div>
      <p class="muted">
        On a phone that already has the app, open <b>Settings › Link a TV or phone</b> and type this code. This page opens by itself once it is linked.
      </p>
      <div class="row end">
        <button
          class="btn ghost"
          onClick={() => {
            pairing.stop();
            setPairing(null);
          }}
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
