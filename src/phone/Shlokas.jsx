import { useEffect, useRef, useState } from 'preact/hooks';
import { shlokasFor, currentVerse, splitVerses } from '../lib/plan.js';
import { prettyDate } from '../lib/dates.js';
import {
  addShloka,
  updateShloka,
  removeShloka,
  saveAudio,
  loadAudio,
  removeAudio,
  markVerseLearned,
  undoVerseLearned,
} from '../store/api.js';
import { canRecord, startRecording, readAudioFile, playRecording, MAX_RECORD_SECONDS } from '../lib/audio.js';
import { KidSwitch, Sheet, toast } from './ui.jsx';

export function Shlokas({ family, shlokas, clock, withPin }) {
  const kids = family.kids || [];
  const [kidId, setKidId] = useState(kids[0]?.id);
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState(null);
  const kid = kids.find((k) => k.id === kidId) || kids[0];
  const list = shlokasFor(shlokas, kid?.id);
  const cv = currentVerse(shlokas, kid?.id, clock.date);

  return (
    <div>
      <KidSwitch kids={kids} value={kid?.id} onChange={(id) => { setKidId(id); setOpen(null); }} />
      <div class="card">
        <div class="row">
          <h2 class="grow">{kid?.name}'s shlokas</h2>
          <button class="btn primary small" onClick={() => setAdding(true)}>
            + Add
          </button>
        </div>
        <p class="muted small" style={{ marginTop: '0px' }}>
          The TV plays the verse she is learning every day. She stays on it until you tap "Learned". Known shlokas are for daily chanting.
        </p>
        {cv && (
          <div class="banner" style={{ margin: '4px 0 0' }}>
            Learning now: {cv.shloka.title}, verse {cv.index + 1} (day {cv.dayCount})
          </div>
        )}
        {!list.length && <p class="muted">No shlokas yet. Tap "+ Add" to add one.</p>}
        {list.map((s, i) => (
          <ShlokaCard
            key={s.id}
            shloka={s}
            open={open === s.id}
            onToggle={() => setOpen(open === s.id ? null : s.id)}
            isCurrent={cv?.shloka.id === s.id}
            currentIndex={cv?.shloka.id === s.id ? cv.index : -1}
            date={clock.date}
            withPin={withPin}
            onUp={i > 0 ? () => swapOrder(list[i - 1], s) : null}
            onDown={i < list.length - 1 ? () => swapOrder(s, list[i + 1]) : null}
          />
        ))}
      </div>
      {adding && <AddShloka kid={kid} count={list.length} onClose={() => setAdding(false)} />}
    </div>
  );
}

async function swapOrder(a, b) {
  const ao = a.order ?? 0;
  const bo = b.order ?? 0;
  await Promise.all([updateShloka(a.id, { order: bo === ao ? ao + 1 : bo }), updateShloka(b.id, { order: ao })]);
}

function AddShloka({ kid, count, onClose }) {
  const [title, setTitle] = useState('');
  const [known, setKnown] = useState(false);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const verses = splitVerses(text);
  return (
    <Sheet title={`Add a shloka for ${kid.name}`} onClose={onClose}>
      <label class="field">
        <span>Name</span>
        <input type="text" value={title} placeholder="e.g. Mahishasura Mardini" onInput={(e) => setTitle(e.currentTarget.value)} />
      </label>
      <label class="checkline">
        <input type="checkbox" checked={known} onChange={(e) => setKnown(e.currentTarget.checked)} />
        She already knows it (for daily chanting, like the Gayatri mantra)
      </label>
      <label class="field">
        <span>The words (leave an empty line between verses)</span>
        <textarea value={text} onInput={(e) => setText(e.currentTarget.value)} placeholder={'Verse 1 line 1\nVerse 1 line 2\n\nVerse 2 line 1\n…'} />
      </label>
      <p class="muted small">{verses.length ? `${verses.length} verse${verses.length > 1 ? 's' : ''}` : 'No words yet. You can also add just the name and record it.'}</p>
      <div class="row end">
        <button class="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          class="btn primary"
          disabled={!title.trim() || busy}
          onClick={async () => {
            setBusy(true);
            try {
              await addShloka({ kid: kid.id, title, known, verses: verses.length ? verses : [''], order: Date.now() + count });
              toast('Shloka added');
              onClose();
            } catch (e) {
              toast('Could not save. Check the internet.');
              setBusy(false);
            }
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}

function ShlokaCard({ shloka, open, onToggle, isCurrent, currentIndex, date, withPin, onUp, onDown }) {
  const verses = shloka.verses || [];
  const learned = verses.filter((v) => v.learnedOn).length;
  const [editing, setEditing] = useState(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const setVerseAudio = async (index, rec) => {
    const old = verses[index]?.audioId;
    const audioId = await saveAudio(rec);
    const next = verses.map((v, i) => (i === index ? { ...v, audioId } : v));
    await updateShloka(shloka.id, { verses: next });
    if (old) removeAudio(old);
    toast('Recording saved');
  };

  const setFullAudio = async (rec) => {
    const old = shloka.fullAudioId;
    const audioId = await saveAudio(rec);
    await updateShloka(shloka.id, { fullAudioId: audioId });
    if (old) removeAudio(old);
    toast('Recording saved');
  };

  return (
    <div class="shloka">
      <div class="s-top">
        <div class="s-title" onClick={onToggle} style={{ cursor: 'pointer' }}>
          {shloka.title}
          <div class="muted small" style={{ fontWeight: 600 }}>
            {shloka.known
              ? `Known, for chanting · ${shloka.fullAudioId ? 'recorded' : 'not recorded yet'}`
              : `${learned} of ${verses.length} verses learned${isCurrent ? ' · learning now' : ''}`}
          </div>
        </div>
        {onUp && (
          <button class="btn small ghost" aria-label="Move up" onClick={onUp}>
            ↑
          </button>
        )}
        {onDown && (
          <button class="btn small ghost" aria-label="Move down" onClick={onDown}>
            ↓
          </button>
        )}
        <button class="btn small" onClick={onToggle}>
          {open ? 'Close' : 'Open'}
        </button>
      </div>

      {open && (
        <div style={{ marginTop: '8px' }}>
          {shloka.known && (
            <div class="verse">
              <div class="v-head">
                <span class="v-num grow">Recording for chanting</span>
              </div>
              <AudioTools audioId={shloka.fullAudioId} onSaved={setFullAudio} withPin={withPin} />
            </div>
          )}
          {verses.map((v, i) => (
            <div key={v.id} class={'verse' + (i === currentIndex ? ' current' : '')}>
              <div class="v-head">
                <span class="v-num grow">
                  {shloka.known ? `Part ${i + 1}` : `Verse ${i + 1}`}
                  {!shloka.known && (v.learnedOn ? ` · learned ${prettyDate(v.learnedOn)}` : i === currentIndex ? ' · learning now' : '')}
                </span>
                <button class="btn small ghost" onClick={() => setEditing(i)}>
                  Edit
                </button>
              </div>
              {v.text ? <div class="v-text">{v.text}</div> : <div class="muted small">No words typed.</div>}
              {!shloka.known && (
                <>
                  <AudioTools audioId={v.audioId} onSaved={(rec) => setVerseAudio(i, rec)} withPin={withPin} />
                  <div class="row" style={{ marginTop: '6px' }}>
                    {v.learnedOn ? (
                      <button class="btn small" onClick={() => undoVerseLearned(shloka, i)}>
                        Not learned yet
                      </button>
                    ) : (
                      <button class="btn small" onClick={() => markVerseLearned(shloka, i, date)}>
                        Learned ✓
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
          ))}
          <div class="row" style={{ marginTop: '8px' }}>
            <button
              class="btn small"
              onClick={async () => {
                const next = [...verses, { id: Math.random().toString(36).slice(2, 10), text: '', audioId: null, startedOn: null, learnedOn: null }];
                await updateShloka(shloka.id, { verses: next });
                setEditing(next.length - 1);
              }}
            >
              + Add a verse
            </button>
            <span class="grow" />
            <button class="btn small danger" onClick={() => setConfirmDelete(true)}>
              Delete
            </button>
          </div>
        </div>
      )}

      {editing !== null && (
        <EditVerse
          shloka={shloka}
          index={editing}
          onClose={() => setEditing(null)}
        />
      )}
      {confirmDelete && (
        <Sheet title={`Delete ${shloka.title}?`} onClose={() => setConfirmDelete(false)}>
          <p>Its words and recordings will be deleted. This cannot be undone.</p>
          <div class="row end">
            <button class="btn ghost" onClick={() => setConfirmDelete(false)}>
              Keep it
            </button>
            <button
              class="btn danger"
              onClick={() =>
                withPin(async () => {
                  await removeShloka(shloka);
                  toast('Deleted');
                }, 'Delete this shloka')
              }
            >
              Delete
            </button>
          </div>
        </Sheet>
      )}
    </div>
  );
}

function EditVerse({ shloka, index, onClose }) {
  const verses = shloka.verses || [];
  const [text, setText] = useState(verses[index]?.text || '');
  return (
    <Sheet title={`${shloka.title}, verse ${index + 1}`} onClose={onClose}>
      <label class="field">
        <span>Words</span>
        <textarea value={text} onInput={(e) => setText(e.currentTarget.value)} />
      </label>
      <div class="row end">
        {verses.length > 1 && (
          <button
            class="btn danger"
            onClick={async () => {
              const v = verses[index];
              await updateShloka(shloka.id, { verses: verses.filter((_, i) => i !== index) });
              if (v?.audioId) removeAudio(v.audioId);
              onClose();
            }}
          >
            Remove verse
          </button>
        )}
        <span class="grow" />
        <button class="btn ghost" onClick={onClose}>
          Cancel
        </button>
        <button
          class="btn primary"
          onClick={async () => {
            await updateShloka(shloka.id, { verses: verses.map((v, i) => (i === index ? { ...v, text: text.trim() } : v)) });
            onClose();
          }}
        >
          Save
        </button>
      </div>
    </Sheet>
  );
}

/** Record, upload or play (with the password) one recording. */
function AudioTools({ audioId, onSaved, withPin }) {
  const [rec, setRec] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const playing = useRef(null);
  const recRef = useRef(null);
  recRef.current = rec;

  useEffect(() => {
    if (!rec) return;
    const started = Date.now();
    const t = setInterval(() => setSeconds(Math.round((Date.now() - started) / 1000)), 250);
    return () => clearInterval(t);
  }, [rec]);

  useEffect(() => () => {
    recRef.current && recRef.current.cancel();
    playing.current && playing.current.stop();
  }, []);

  const start = async () => {
    try {
      setSeconds(0);
      setRec(await startRecording());
    } catch (e) {
      toast('The microphone is blocked. Allow it in the browser settings.');
    }
  };

  const stop = async () => {
    const r = rec;
    setRec(null);
    setBusy(true);
    try {
      const out = await r.stop();
      await onSaved(out);
    } catch (e) {
      toast('Could not save the recording.');
    }
    setBusy(false);
  };

  const upload = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      await onSaved(await readAudioFile(file));
    } catch (e) {
      toast(e.message || 'Could not use that file.');
    }
    setBusy(false);
  };

  const play = () =>
    withPin(async () => {
      const a = await loadAudio(audioId);
      if (!a) return toast('Recording not found.');
      playing.current && playing.current.stop();
      playing.current = playRecording(a.data);
    }, 'Play on this phone');

  if (rec) {
    return (
      <div class="row" style={{ marginTop: '6px' }}>
        <span class="rec-dot" /> <b>Recording… {seconds}s</b>
        <span class="muted small">(up to {MAX_RECORD_SECONDS}s)</span>
        <span class="grow" />
        <button class="btn small saffron" onClick={stop}>
          ■ Stop and save
        </button>
      </div>
    );
  }

  return (
    <div class="row" style={{ marginTop: '6px' }}>
      <span class={'pill ' + (audioId ? 'green' : '')}>{audioId ? '🎙️ Recorded' : '🎙️ No recording'}</span>
      <span class="grow" />
      {canRecord() && (
        <button class="btn small" disabled={busy} onClick={start}>
          ● {audioId ? 'Record again' : 'Record'}
        </button>
      )}
      <button class="btn small" disabled={busy} onClick={() => fileRef.current && fileRef.current.click()}>
        ⤒ File
      </button>
      {audioId && (
        <button class="btn small" disabled={busy} onClick={play}>
          ▶ Play
        </button>
      )}
      <input ref={fileRef} type="file" accept="audio/*" style={{ display: 'none' }} onChange={(e) => upload(e.currentTarget.files[0])} />
    </div>
  );
}
