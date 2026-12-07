import { useEffect, useState } from 'preact/hooks';
import { createPortal } from 'preact/compat';
import { prettyDate, fmtTime } from '../lib/dates.js';
import {
  tasksFor,
  taskDueToday,
  unlockState,
  isTicked,
  appSecondsLeft,
  lightsOutFor,
  screensOffFor,
  tvLimitFor,
  isFamilyDay,
  currentVerse,
  practiceDone,
  whenLabel,
} from '../lib/plan.js';
import { exercisesFor, meditationFor, solveFor, habitFor, drawingFor, familyActivityFor } from '../lib/daily.js';
import { poseFor } from '../lib/yoga.js';
import { kidSvg } from '../lib/kidFigure.js';
import { worksheetSvg } from '../lib/worksheet.js';
import { tick, addExtraMinutes, markPractice, clearPractice, markVerseLearned } from '../store/api.js';
import { Avatar, toast } from './ui.jsx';

function fmtClock(ms) {
  const d = new Date(ms);
  return d.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' }).toLowerCase();
}

function mins(n) {
  if (n >= 60) {
    const h = Math.floor(n / 60);
    const m = n % 60;
    return m ? `${h} h ${m} min` : `${h} h`;
  }
  return `${n} min`;
}

function names(list) {
  if (list.length <= 1) return list.join('');
  return list.slice(0, -1).join(', ') + ' and ' + list[list.length - 1];
}

export function Today({ family, day, shlokas, clock, withPin, onRemote }) {
  const date = clock.date;
  const settings = family.settings || {};
  const lightsOut = lightsOutFor(settings, date);
  const screensOff = screensOffFor(settings, date);
  const [printKids, setPrintKids] = useState(null);
  return (
    <div>
      <div class="row" style={{ marginTop: '2px' }}>
        <div class="grow">
          <div style={{ fontWeight: 800, fontSize: '20px' }}>{prettyDate(date, true)}</div>
        </div>
        <button class="btn remote-btn" onClick={onRemote}>
          🎮 Remote
        </button>
      </div>
      {isFamilyDay(family, date) && <div class="banner">🎉 Sunday is the family day: one family activity and a one-minute show by each girl.</div>}
      <div class="info-row" style={{ marginTop: '8px' }}>
        <span class="pill indigo">🌙 Lights out {fmtTime(lightsOut)}</span>
        <span class="pill">📺 TV app sleeps {fmtTime(screensOff)}</span>
        <span class="pill">📺 All TV today: up to {mins(tvLimitFor(settings, date))}</span>
      </div>
      <DayPlan family={family} date={date} onPrint={setPrintKids} />
      {(family.kids || []).map((kid) => (
        <KidCard key={kid.id} kid={kid} family={family} day={day} shlokas={shlokas} date={date} withPin={withPin} />
      ))}
      {printKids && <WorksheetPrint kids={printKids} date={date} onClose={() => setPrintKids(null)} />}
    </div>
  );
}

function PlanItem({ emoji, title, when, line, children }) {
  return (
    <details class="plan-item">
      <summary>
        <span class="pi-emoji">{emoji}</span>
        <span class="pi-text">
          <span class="pi-title">
            {title} {when && <span class="pi-when">{when}</span>}
          </span>
          <span class="pi-line">{line}</span>
        </span>
        <span class="pi-more">How</span>
      </summary>
      <div class="pi-how">{children}</div>
    </details>
  );
}

/** The day's plan, made by the app: the same for every phone and the TV. */
function DayPlan({ family, date, onPrint }) {
  const kids = family.kids || [];
  const due = (id) => taskDueToday(family, id, date);
  const pose = poseFor(date);
  const med = meditationFor(date);
  const solve = solveFor(date);
  const habit = habitFor(date);
  const drawingKids = kids.filter((k) => tasksFor(family, k.id, date).some((t) => t.id === 'drawing'));
  const sheetKids = kids.filter((k) => tasksFor(family, k.id, date).some((t) => t.id === 'worksheet'));
  return (
    <div class="card plan">
      <h2>Today's plan</h2>
      {due('meditation') && (
        <PlanItem emoji="🙏" title="Morning meditation" when="after waking up" line={`${med.name}, for both girls`}>
          <p>{med.how}</p>
          <p class="muted">A girl who will not sit may lie down and listen. Tick it for each girl below; with the yoga pose, it opens her TV.</p>
        </PlanItem>
      )}
      {due('yoga') && (
        <PlanItem emoji="🧘" title={`Yoga pose: ${pose.name}`} when="on the TV" line={`${pose.breaths} slow breaths, ${pose.sides ? 'each side' : 'two times'}. Then three exercises.`}>
          <div class="pose-grid">
            {pose.steps.map((st, i) => (
              <div class="pose-step" key={i}>
                <div class="pose-fig" dangerouslySetInnerHTML={{ __html: kidSvg(st.f, { color: '#ff7a59', prev: i ? pose.steps[i - 1].f : null, label: `Step ${i + 1}` }) }} />
                <div class="ps-text">
                  <b>{i + 1}</b> {st.say}
                </div>
              </div>
            ))}
          </div>
          <p class="muted">
            {pose.sanskrit}. Grey shows where she was; the arrows show what moves. On her TV, press OK on the yoga card: the girl on the screen shows each step, waits for her
            to copy it, counts the breaths, and ticks yoga when she finishes. If both girls do it together, press the 👭 button with her sister's name, and it counts for both.
          </p>
          <p>
            <b>Then three exercises:</b>
          </p>
          <ul class="ex-list">
            {exercisesFor(date).map((e) => (
              <li key={e.name}>
                <b>{e.name}.</b> {e.how}
              </li>
            ))}
          </ul>
        </PlanItem>
      )}
      {due('solve') && (
        <PlanItem emoji="🧩" title={`Solve: ${solve.kind}`} when="daytime" line={solve.task}>
          {solve.needs && solve.needs !== 'nothing' && (
            <p>
              <b>Needs:</b> {solve.needs}.
            </p>
          )}
          <p>
            <b>This week's thinking habit:</b> {habit.name}. Ask: "{habit.ask}"
          </p>
          <p class="muted">Say the problem, then wait. Let them try, fail and try again. Ask instead of telling, and praise trying and new ideas. Kayra gets an easier version or a helper's job.</p>
        </PlanItem>
      )}
      {drawingKids.length > 0 && (
        <PlanItem emoji="🖍️" title={`Drawing for ${names(drawingKids.map((k) => k.name))}`} when="evening" line={drawingFor(date)}>
          <p class="muted">She chooses the colours. Then she shows it in show and tell.</p>
        </PlanItem>
      )}
      {due('showtell') && (
        <PlanItem emoji="🎤" title="Show and tell" when="evening" line="Each girl shows what she made or did and says one thing about it.">
          <p class="muted">Listen, ask one question, and praise the effort and one detail.</p>
        </PlanItem>
      )}
      {due('family') && (
        <PlanItem emoji="🎉" title="Family activity" when="Sunday" line={familyActivityFor(date)}>
          <p class="muted">30 to 45 minutes for everyone. It ends with a one-minute show by each girl: a song, a rhyme, a shloka or a dance. Everyone claps for both.</p>
        </PlanItem>
      )}
      {sheetKids.length > 0 && (
        <div class="plan-print">
          <span class="pi-emoji">📝</span>
          <span class="pi-text">
            <span class="pi-title">
              Worksheets <span class="pi-when">any time</span>
            </span>
            <span class="pi-line">A new page for each girl today. Print it and she works alone.</span>
          </span>
          <div class="print-btns">
            {sheetKids.map((k) => (
              <button key={k.id} class="btn small" onClick={() => onPrint([k])}>
                🖨️ {k.name}
              </button>
            ))}
            {sheetKids.length > 1 && (
              <button class="btn small primary" onClick={() => onPrint(sheetKids)}>
                🖨️ Both
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Today's worksheet pages, ready to print (A4) from the phone. */
function WorksheetPrint({ kids, date, onClose }) {
  useEffect(() => {
    document.body.classList.add('printing');
    return () => document.body.classList.remove('printing');
  }, []);
  return createPortal(
    <div class="print-root">
      <div class="print-bar">
        <button class="btn ghost small" onClick={onClose}>
          ✕ Close
        </button>
        <div class="grow">
          <b>{names(kids.map((k) => k.name))}</b>
          <div class="muted small">Worksheet, {prettyDate(date)} · A4</div>
        </div>
        <button
          class="btn primary"
          onClick={() => {
            try {
              window.print();
            } catch (e) {
              toast('Printing is not available here. Open the app in the phone browser.');
            }
          }}
        >
          🖨️ Print
        </button>
      </div>
      <div class="print-tip">
        A grown-up explains the signs once: ✏️ trace or draw, 🖍️ colour, ⭕ circle, 👀 look and remember. She looks at the top pictures, folds the strip back, and at the end
        circles the ones she saw.
      </div>
      <div class="print-pages">
        {kids.map((k) => (
          <div class="ws-page" key={k.id} dangerouslySetInnerHTML={{ __html: worksheetSvg(k, date) }} />
        ))}
      </div>
    </div>,
    document.body
  );
}

function KidCard({ kid, family, day, shlokas, date, withPin }) {
  const tasks = tasksFor(family, kid.id, date);
  const lock = unlockState(family, day, kid.id, date);
  const allowed = (family.settings?.appMinutes ?? 30) + (day?.extraMinutes?.[kid.id] || 0);
  const used = Math.round((day?.tvSeconds?.[kid.id] || 0) / 60);
  const left = Math.round(appSecondsLeft(family, day, kid.id) / 60);
  const memToday = day?.memory?.[kid.id];
  const level = family.memory?.[kid.id]?.missing?.level ?? kid.memoryStart ?? 3;
  const cv = currentVerse(shlokas, kid.id, date);
  const [busyTask, setBusyTask] = useState(null);

  const toggle = async (t) => {
    setBusyTask(t.id);
    try {
      await tick(date, kid.id, t.id, !isTicked(day, kid.id, t.id));
    } catch (e) {
      toast('Could not save. Check the internet.');
    }
    setBusyTask(null);
  };

  const practiceKinds = kid.practice === 'both' ? ['meditation', 'chanting'] : kid.practice && kid.practice !== 'none' ? [kid.practice] : [];

  return (
    <div class="card" style={{ borderTop: `5px solid ${kid.color}` }}>
      <div class="kid-head">
        <Avatar kid={kid} />
        <div class="name">{kid.name}</div>
        {lock.unlocked ? (
          <span class="pill green">📺 TV open</span>
        ) : (
          <span class="pill amber">🔒 {lock.missing.length} to go</span>
        )}
      </div>
      <div>
        {tasks.map((t) => {
          const done = isTicked(day, kid.id, t.id);
          const info = day?.ticks?.[kid.id]?.[t.id];
          return (
            <div
              key={t.id}
              class={'task' + (done ? ' done' : '')}
              role="checkbox"
              aria-checked={done}
              tabIndex={0}
              onClick={() => busyTask !== t.id && toggle(t)}
              onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && toggle(t)}
            >
              <div class="check">{done ? '✓' : ''}</div>
              <div class="t-emoji">{t.emoji}</div>
              <div class="t-text">
                <div class="t-title">
                  {t.title} {t.unlocks && <span class="lock-icon" title="Opens the TV app">🔑</span>}
                </div>
                <div class="t-meta">
                  {done && info
                    ? info.tv
                      ? `Done on the TV, ${fmtClock(info.at)}`
                      : `Ticked by ${info.by || 'someone'}, ${fmtClock(info.at)}`
                    : t.tv === 'yoga'
                    ? 'She does it on the TV · opens the TV'
                    : `${whenLabel(t.when)}${t.unlocks ? ' · opens the TV' : ''}`}
                </div>
              </div>
            </div>
          );
        })}
        {!tasks.length && <p class="muted small">No offline tasks today.</p>}
      </div>

      {practiceKinds.map((kind) => {
        const done = practiceDone(day, kid.id, kind);
        const info = day?.practice?.[kid.id]?.[kind];
        return (
          <div class="stat-row" key={kind}>
            <div style={{ fontSize: '22px' }}>{kind === 'meditation' ? '🧘' : '🔔'}</div>
            <div class="s-label">
              <b>{kind === 'meditation' ? 'Meditation' : 'Chanting'}</b>
              <span>{done ? `Done at ${fmtClock(info.at)}${info.minutes ? `, ${info.minutes} min` : ''}` : 'Not yet today'}</span>
            </div>
            {done ? (
              <button class="btn small" onClick={() => clearPractice(date, kid.id, kind)}>
                Undo
              </button>
            ) : (
              <button class="btn small" onClick={() => markPractice(date, kid.id, kind, { by: 'grown-up' })}>
                Done
              </button>
            )}
          </div>
        );
      })}

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>📺</div>
        <div class="s-label">
          <b>TV app time</b>
          <span>
            {used} of {allowed} min used, {left} min left
          </span>
          <div class="bar">
            <i style={{ width: `${Math.min(100, (used / Math.max(1, allowed)) * 100)}%` }} />
          </div>
        </div>
        <button
          class="btn small"
          onClick={() =>
            withPin(async () => {
              await addExtraMinutes(date, kid.id, 10);
              toast(`10 more minutes for ${kid.name} today`);
            }, 'Give 10 more minutes')
          }
        >
          +10 min
        </button>
      </div>

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>🧠</div>
        <div class="s-label">
          <b>Memory game</b>
          <span>
            {memToday?.best ? `Best today: ${memToday.best} pictures` : memToday?.rounds ? 'Played today, no right answer yet' : 'Not played yet today'} · level {level}
          </span>
        </div>
      </div>

      <div class="stat-row">
        <div style={{ fontSize: '22px' }}>🕉️</div>
        <div class="s-label">
          <b>Shloka</b>
          <span>
            {cv
              ? `${cv.shloka.title}: verse ${cv.index + 1} of ${cv.total}, day ${cv.dayCount}${cv.dayCount >= 7 ? ' (a week: mark it when she can chant it)' : ''}`
              : 'No verse to learn. Add a shloka in Shlokas.'}
          </span>
        </div>
        {cv && (
          <button
            class="btn small"
            onClick={async () => {
              await markVerseLearned(cv.shloka, cv.index, date);
              toast(`Verse ${cv.index + 1} learned. The next one starts today.`);
            }}
          >
            Learned ✓
          </button>
        )}
      </div>
    </div>
  );
}
