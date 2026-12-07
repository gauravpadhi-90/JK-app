import { useState } from 'preact/hooks';
import { claimPairing, getDevice, setDevice, saveFamily, changePin, forgetDevice, watchDevices, noteDevice, isPreviewData } from '../store/api.js';
import { useWatch } from '../shared/hooks.js';
import { ALL_DAYS, WHEN, whenLabel } from '../lib/plan.js';
import { dayName, prettyDate } from '../lib/dates.js';
import { shortId } from '../lib/ids.js';
import { Sheet, Days, EmojiPick, toast } from './ui.jsx';
import { PinPad } from './PinPad.jsx';

export function Settings({ family, onOpenTv }) {
  const device = getDevice();
  return (
    <div>
      <ThisPhone device={device} />
      <LinkDevice />
      <Girls family={family} />
      <Tasks family={family} />
      <TvTime family={family} />
      <SleepPlan family={family} />
      <Password />
      <Backup family={family} device={device} onOpenTv={onOpenTv} />
    </div>
  );
}

function ThisPhone({ device }) {
  const [name, setName] = useState(device.name || '');
  return (
    <div class="card">
      <h2>This phone</h2>
      <label class="field">
        <span>Name shown when you tick a task</span>
        <input type="text" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      </label>
      <div class="row end">
        <button
          class="btn small primary"
          disabled={!name.trim() || name.trim() === device.name}
          onClick={async () => {
            setDevice({ name: name.trim() });
            await noteDevice().catch(() => {});
            toast('Saved');
          }}
        >
          Save name
        </button>
      </div>
    </div>
  );
}

function LinkDevice() {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [devices] = useWatch((cb) => watchDevices(cb), []);
  return (
    <div class="card">
      <h2>Link a TV or phone</h2>
      <p class="muted small" style={{ marginTop: '0px' }}>
        Open the app on the TV or the new phone. It shows a 6-number code. Type it here.
      </p>
      <div class="row">
        <input
          type="tel"
          inputMode="numeric"
          maxLength={6}
          value={code}
          placeholder="123456"
          onInput={(e) => setCode(e.currentTarget.value.replace(/\D/g, ''))}
          style={{ flex: 1, fontSize: '22px', letterSpacing: '6px', padding: '10px 12px', borderRadius: '12px', border: '2px solid #e6dccb', minWidth: '0px' }}
        />
        <button
          class="btn primary"
          disabled={code.length !== 6 || busy}
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              await claimPairing(code);
              setCode('');
              toast('Linked! It opens by itself in a moment.');
            } catch (e) {
              setError(e.message);
            }
            setBusy(false);
          }}
        >
          Link
        </button>
      </div>
      {error && <p class="pin-error" style={{ textAlign: 'left' }}>{error}</p>}
      {devices && devices.length > 0 && (
        <>
          <h3>Linked</h3>
          {devices
            .slice()
            .sort((a, b) => (b.lastSeen || 0) - (a.lastSeen || 0))
            .map((d) => (
              <div key={d.id} class="small" style={{ padding: '3px 0' }}>
                {d.kind === 'tv' ? '📺' : '📱'} <b>{d.name}</b>
                <span class="muted"> · last used {d.lastSeen ? new Date(d.lastSeen).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '–'}</span>
              </div>
            ))}
        </>
      )}
    </div>
  );
}

function Girls({ family }) {
  const [edit, setEdit] = useState(null);
  return (
    <div class="card">
      <h2>The girls</h2>
      {(family.kids || []).map((k, i) => (
        <div key={k.id} class="row" style={{ padding: '6px 0' }}>
          <span style={{ fontSize: '26px' }}>{k.emoji}</span>
          <div class="grow">
            <b>{k.name}</b>
            <div class="muted small">
              On the TV daily: {k.practice === 'meditation' ? 'meditation' : k.practice === 'chanting' ? 'chanting' : k.practice === 'both' ? 'meditation and chanting' : 'shloka and games'} · memory level{' '}
              {family.memory?.[k.id]?.missing?.level ?? k.memoryStart} · {k.worksheet === 'little' ? 'younger' : 'older'} worksheet
            </div>
          </div>
          <button class="btn small" onClick={() => setEdit(i)}>
            Edit
          </button>
        </div>
      ))}
      {edit !== null && <EditGirl family={family} index={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function EditGirl({ family, index, onClose }) {
  const kid = family.kids[index];
  const [name, setName] = useState(kid.name);
  const [emoji, setEmoji] = useState(kid.emoji);
  const [practice, setPractice] = useState(kid.practice || 'none');
  const [sheet, setSheet] = useState(kid.worksheet || 'big');
  const [level, setLevel] = useState(family.memory?.[kid.id]?.missing?.level ?? kid.memoryStart ?? 3);
  const [extra, setExtra] = useState(kid.lookExtra || 0);
  return (
    <Sheet title={`Edit ${kid.name}`} onClose={onClose}>
      <label class="field">
        <span>Name</span>
        <input type="text" value={name} onInput={(e) => setName(e.currentTarget.value)} />
      </label>
      <div class="field">
        <span>Picture</span>
        <EmojiPick value={emoji} onChange={setEmoji} />
      </div>
      <label class="field">
        <span>Also on the TV every day (the morning meditation is a task)</span>
        <select value={practice} onChange={(e) => setPractice(e.currentTarget.value)}>
          <option value="chanting">Chanting (Gayatri and her shlokas)</option>
          <option value="meditation">Meditation with a bell</option>
          <option value="both">Both</option>
          <option value="none">Nothing extra</option>
        </select>
      </label>
      <label class="field">
        <span>Worksheet page</span>
        <select value={sheet} onChange={(e) => setSheet(e.currentTarget.value)}>
          <option value="big">Older: name or numbers, bigger maze, counting, patterns</option>
          <option value="little">Younger: capital letters, small maze, matching, colouring</option>
        </select>
      </label>
      <label class="field">
        <span>Memory game: pictures to start with (2 to 12)</span>
        <input type="number" min={2} max={12} value={level} onInput={(e) => setLevel(Number(e.currentTarget.value))} />
      </label>
      <label class="field">
        <span>Extra seconds to look at the pictures (0 for none)</span>
        <input type="number" min={0} max={5} step={0.5} value={extra} onInput={(e) => setExtra(Number(e.currentTarget.value))} />
      </label>
      <div class="row end">
        <button class="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          class="btn primary"
          disabled={!name.trim()}
          onClick={async () => {
            const kids = family.kids.map((k, i) => (i === index ? { ...k, name: name.trim(), emoji, practice, worksheet: sheet, lookExtra: Math.max(0, Math.min(5, extra || 0)) } : k));
            const lv = Math.max(2, Math.min(12, Math.round(level || 3)));
            await saveFamily({ kids, memory: { [kid.id]: { missing: { level: lv } } } });
            toast('Saved');
            onClose();
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}

function Tasks({ family }) {
  const [edit, setEdit] = useState(null);
  const tasks = family.tasks || [];
  const kids = family.kids || [];
  const daysText = (d) => (!d || d.length === 7 ? 'every day' : d.length === 6 && !d.includes(0) ? 'Mon to Sat' : d.map((x) => dayName(x)).join(', '));
  return (
    <div class="card">
      <div class="row">
        <h2 class="grow">Daily tasks</h2>
        <button class="btn small primary" onClick={() => setEdit('new')}>
          + Add
        </button>
      </div>
      <p class="muted small" style={{ marginTop: '0px' }}>
        Tasks with 🔑 must be done before the TV app opens for that girl. The yoga pose is done on the TV, which ticks it; the others are ticked here.
      </p>
      {tasks.map((t, i) => (
        <div key={t.id} class="row" style={{ padding: '6px 0', borderTop: '1px solid #f3ece1' }}>
          <span style={{ fontSize: '24px' }}>{t.emoji}</span>
          <div class="grow">
            <b>
              {t.title} {t.unlocks ? '🔑' : ''}
            </b>
            <div class="muted small">
              {kids.filter((k) => (t.kids || []).includes(k.id)).map((k) => k.name).join(' and ') || 'nobody'} · {daysText(t.days)} · {t.tv === 'yoga' ? 'on the TV' : whenLabel(t.when).toLowerCase()}
            </div>
          </div>
          <button class="btn small" onClick={() => setEdit(i)}>
            Edit
          </button>
        </div>
      ))}
      {edit !== null && <EditTask family={family} index={edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

function EditTask({ family, index, onClose }) {
  const isNew = index === 'new';
  const t = isNew ? { id: shortId(8), title: '', emoji: '⭐', kids: (family.kids || []).map((k) => k.id), days: ALL_DAYS, unlocks: true } : family.tasks[index];
  const [title, setTitle] = useState(t.title);
  const [emoji, setEmoji] = useState(t.emoji);
  const [kids, setKids] = useState(t.kids || []);
  const [days, setDays] = useState(t.days || ALL_DAYS);
  const [unlocks, setUnlocks] = useState(!!t.unlocks);
  const [when, setWhen] = useState(t.when || 'any');
  const save = async (tasks) => {
    await saveFamily({ tasks });
    toast('Saved');
    onClose();
  };
  return (
    <Sheet title={isNew ? 'New offline task' : `Edit ${t.title}`} onClose={onClose}>
      <label class="field">
        <span>Task</span>
        <input type="text" value={title} placeholder="e.g. Drawing" onInput={(e) => setTitle(e.currentTarget.value)} />
      </label>
      <div class="field">
        <span>Picture (the TV shows it)</span>
        <EmojiPick value={emoji} onChange={setEmoji} />
      </div>
      <div class="field">
        <span>For</span>
        {(family.kids || []).map((k) => (
          <label class="checkline" key={k.id}>
            <input
              type="checkbox"
              checked={kids.includes(k.id)}
              onChange={(e) => setKids(e.currentTarget.checked ? [...kids, k.id] : kids.filter((x) => x !== k.id))}
            />
            {k.emoji} {k.name}
          </label>
        ))}
      </div>
      <div class="field">
        <span>Days</span>
        <Days value={days} onChange={setDays} />
      </div>
      <label class="field">
        <span>When</span>
        <select value={when} onChange={(e) => setWhen(e.currentTarget.value)}>
          {WHEN.map(([v, label]) => (
            <option key={v} value={v}>
              {label}
            </option>
          ))}
        </select>
      </label>
      {t.tv === 'yoga' && <p class="muted small">She does this on the TV: today's yoga pose, guided and ticked by the TV.</p>}
      <label class="checkline">
        <input type="checkbox" checked={unlocks} onChange={(e) => setUnlocks(e.currentTarget.checked)} />
        🔑 Must be done before the TV app opens
      </label>
      <div class="row end" style={{ marginTop: '8px' }}>
        {!isNew && (
          <button class="btn danger" onClick={() => save(family.tasks.filter((_, i) => i !== index))}>
            Delete
          </button>
        )}
        <span class="grow" />
        <button class="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          class="btn primary"
          disabled={!title.trim() || !kids.length || !days.length}
          onClick={() => {
            const next = { ...t, title: title.trim(), emoji, kids, days, unlocks, when };
            const tasks = isNew ? [...(family.tasks || []), next] : family.tasks.map((x, i) => (i === index ? next : x));
            save(tasks);
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}

function TvTime({ family }) {
  const s = family.settings || {};
  const [minutes, setMinutes] = useState(s.appMinutes ?? 30);
  return (
    <div class="card">
      <h2>TV app time</h2>
      <label class="field">
        <span>Minutes each girl may use the TV app every day</span>
        <input type="number" min={5} max={120} step={5} value={minutes} onInput={(e) => setMinutes(Number(e.currentTarget.value))} />
      </label>
      <p class="muted small">This time counts toward the TV limit. Use "+10 min" on Today for a one-day extra.</p>
      <div class="row end">
        <button
          class="btn small primary"
          disabled={minutes === s.appMinutes || !minutes}
          onClick={async () => {
            await saveFamily({ settings: { appMinutes: Math.max(5, Math.min(120, Math.round(minutes))) } });
            toast('Saved');
          }}
        >
          Save
        </button>
      </div>
    </div>
  );
}

function SleepPlan({ family }) {
  const s = family.settings || {};
  const [steps, setSteps] = useState((s.lightsOut || []).slice().sort((a, b) => (a.from < b.from ? -1 : 1)));
  const [before, setBefore] = useState(s.screensOffBefore ?? 60);
  const [morning, setMorning] = useState(s.morningOpen || '05:00');
  const set = (i, patch) => setSteps(steps.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  return (
    <div class="card">
      <h2>Sleep plan</h2>
      <p class="muted small" style={{ marginTop: '0px' }}>
        Lights out from each date. The TV app goes to sleep before lights out.
      </p>
      {steps.map((st, i) => (
        <div class="row" key={i} style={{ margin: '6px 0' }}>
          <input type="date" value={st.from} onInput={(e) => set(i, { from: e.currentTarget.value })} style={{ flex: 1, padding: '8px', borderRadius: '10px', border: '2px solid #e6dccb', minWidth: '0px' }} />
          <input type="time" value={st.time} onInput={(e) => set(i, { time: e.currentTarget.value })} style={{ width: '120px', padding: '8px', borderRadius: '10px', border: '2px solid #e6dccb' }} />
          <button class="btn small ghost" aria-label="Remove" onClick={() => setSteps(steps.filter((_, j) => j !== i))}>
            ✕
          </button>
        </div>
      ))}
      <button class="btn small" onClick={() => setSteps([...steps, { from: steps.length ? steps[steps.length - 1].from : '2026-12-07', time: '21:30' }])}>
        + Add a step
      </button>
      <label class="field">
        <span>TV app sleeps this many minutes before lights out</span>
        <input type="number" min={0} max={180} step={15} value={before} onInput={(e) => setBefore(Number(e.currentTarget.value))} />
      </label>
      <label class="field">
        <span>TV app wakes up at</span>
        <input type="time" value={morning} onInput={(e) => setMorning(e.currentTarget.value)} />
      </label>
      <div class="row end">
        <button
          class="btn small primary"
          disabled={!steps.length || steps.some((x) => !x.from || !x.time)}
          onClick={async () => {
            await saveFamily({ settings: { lightsOut: steps, screensOffBefore: Math.max(0, before || 0), morningOpen: morning } });
            toast('Saved');
          }}
        >
          Save
        </button>
      </div>
    </div>
  );
}

function Password() {
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [first, setFirst] = useState('');
  const [error, setError] = useState('');
  return (
    <div class="card">
      <h2>Parents' password</h2>
      <button class="btn small" onClick={() => { setOpen(true); setStep(1); }}>
        Change password
      </button>
      {open && (
        <Sheet title={step === 1 ? 'New password' : 'Type it again'} onClose={() => setOpen(false)}>
          <PinPad
            length={4}
            error={error}
            onDone={async (p) => {
              if (step === 1) {
                setFirst(p);
                setStep(2);
                return;
              }
              if (p !== first) {
                setError('They did not match. Start again.');
                setTimeout(() => setError(''), 1500);
                setStep(1);
                return;
              }
              await changePin(p);
              toast('Password changed');
              setOpen(false);
            }}
          />
        </Sheet>
      )}
    </div>
  );
}

function Backup({ family, device, onOpenTv }) {
  const [show, setShow] = useState(false);
  const [confirm, setConfirm] = useState(false);
  return (
    <div class="card danger-zone">
      <h2>More</h2>
      <div class="row" style={{ margin: '6px 0' }}>
        <button class="btn small" onClick={onOpenTv}>
          📺 Try the TV app on this device
        </button>
      </div>
      <div class="row" style={{ margin: '6px 0' }}>
        <button class="btn small" onClick={() => setShow(!show)}>
          {show ? 'Hide' : 'Show'} the family backup code
        </button>
      </div>
      {show && (
        <p class="small">
          <code style={{ wordBreak: 'break-all', fontSize: '15px' }}>{device.familyId}</code>
          <br />
          <span class="muted">Anyone with this code can see and change the girls' data. Write it down and keep it safe; never share it.</span>
        </p>
      )}
      <div class="row" style={{ margin: '6px 0' }}>
        <button class="btn small danger" onClick={() => setConfirm(true)}>
          Unlink this phone
        </button>
      </div>
      {isPreviewData() && <p class="muted small">Preview: data stays in this browser. Created {family.createdAt ? prettyDate(new Date(family.createdAt).toISOString().slice(0, 10)) : ''}.</p>}
      {confirm && (
        <Sheet title="Unlink this phone?" onClose={() => setConfirm(false)}>
          <p>The family's data stays safe. To use this phone again, link it with a code from another phone.</p>
          <div class="row end">
            <button class="btn ghost" onClick={() => setConfirm(false)}>
              Cancel
            </button>
            <button class="btn danger" onClick={() => forgetDevice()}>
              Unlink
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}
