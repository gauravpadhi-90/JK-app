import { useEffect, useState } from 'preact/hooks';
import { addDays, weekday, dayName, prettyDate } from '../lib/dates.js';
import { tasksFor, isTicked, shlokasFor } from '../lib/plan.js';
import { getDays } from '../store/api.js';
import { KidSwitch } from './ui.jsx';

const SPAN = 14;

export function Progress({ family, day, shlokas, clock }) {
  const kids = family.kids || [];
  const [kidId, setKidId] = useState(kids[0]?.id);
  const [days, setDays] = useState(null);
  const kid = kids.find((k) => k.id === kidId) || kids[0];

  const dates = Array.from({ length: SPAN }, (_, i) => addDays(clock.date, i - SPAN + 1));

  useEffect(() => {
    let alive = true;
    getDays(dates).then((d) => alive && setDays(d)).catch(() => alive && setDays({}));
    return () => {
      alive = false;
    };
  }, [clock.date, kid?.id]);

  // Keep today live.
  const all = days ? { ...days, [clock.date]: day || null } : null;

  if (!kid) return null;

  const practiceKinds = kid.practice === 'both' ? ['meditation', 'chanting'] : kid.practice && kid.practice !== 'none' ? [kid.practice] : [];
  const week = dates.slice(-7);

  const rows = all
    ? week.map((d) => {
        const dd = all[d];
        const tasks = tasksFor(family, kid.id, d);
        const done = tasks.filter((t) => isTicked(dd, kid.id, t.id)).length;
        return {
          d,
          tasks: `${done}/${tasks.length}`,
          memory: dd?.memory?.[kid.id]?.best || null,
          practice: practiceKinds.map((k) => !!dd?.practice?.[kid.id]?.[k]),
          minutes: Math.round((dd?.tvSeconds?.[kid.id] || 0) / 60),
        };
      })
    : [];

  const memWeek = rows.map((r) => r.memory).filter(Boolean);
  const prevWeek = all ? dates.slice(0, 7).map((d) => all[d]?.memory?.[kid.id]?.best).filter(Boolean) : [];
  const practiceDays = rows.filter((r) => r.practice.some(Boolean)).length;
  const versesLearned = shlokasFor(shlokas, kid.id).reduce((n, s) => n + (s.known ? 0 : (s.verses || []).filter((v) => v.learnedOn).length), 0);
  const versesThisWeek = shlokasFor(shlokas, kid.id).reduce(
    (n, s) => n + (s.verses || []).filter((v) => v.learnedOn && v.learnedOn >= week[0]).length,
    0
  );
  const maxMem = Math.max(4, ...dates.map((d) => (all?.[d]?.memory?.[kid.id]?.best || 0)));

  return (
    <div>
      <KidSwitch kids={kids} value={kid.id} onChange={setKidId} />
      <div class="card">
        <h2>{kid.name}: this week</h2>
        {!all && <p class="muted">Loading…</p>}
        {all && (
          <>
            <div class="info-row">
              <span class="pill indigo">
                🧠 {memWeek.length ? `Memory best ${Math.max(...memWeek)} pictures` : 'No memory games yet'}
                {memWeek.length && prevWeek.length ? ` (last week ${Math.max(...prevWeek)})` : ''}
              </span>
              {practiceKinds.length > 0 && (
                <span class="pill">
                  {practiceKinds[0] === 'meditation' ? '🧘' : '🔔'} {practiceDays} of 7 days
                </span>
              )}
              <span class="pill">🕉️ {versesLearned} verses learned{versesThisWeek ? `, ${versesThisWeek} this week` : ''}</span>
            </div>
            <table class="ptable" style={{ marginTop: '10px' }}>
              <thead>
                <tr>
                  <th>Day</th>
                  <th>Tasks</th>
                  <th class="num">Memory</th>
                  {practiceKinds.map((k) => (
                    <th key={k}>{k === 'meditation' ? 'Medit.' : 'Chant'}</th>
                  ))}
                  <th class="num">TV app</th>
                </tr>
              </thead>
              <tbody>
                {rows
                  .slice()
                  .reverse()
                  .map((r) => (
                    <tr key={r.d}>
                      <td>{r.d === clock.date ? 'Today' : `${dayName(weekday(r.d))} ${Number(r.d.slice(8))}`}</td>
                      <td>{r.tasks}</td>
                      <td class="num">{r.memory || '–'}</td>
                      {r.practice.map((p, i) => (
                        <td key={i}>{p ? '✓' : '–'}</td>
                      ))}
                      <td class="num">{r.minutes ? `${r.minutes} min` : '–'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </>
        )}
      </div>
      {all && (
        <div class="card">
          <h2>Memory, last 2 weeks</h2>
          <p class="muted small" style={{ marginTop: '0px' }}>
            The most pictures she remembered each day. For grown-ups only: no marks, no comparing the sisters.
          </p>
          <div class="minibars" style={{ marginTop: '22px' }}>
            {dates.map((d) => {
              const v = all[d]?.memory?.[kid.id]?.best || 0;
              return (
                <div key={d} class={'b' + (v ? ' has' : '')} style={{ height: `${v ? Math.max(10, (v / maxMem) * 100) : 4}%` }} title={`${prettyDate(d)}: ${v || 'not played'}`}>
                  {v ? <span>{v}</span> : null}
                </div>
              );
            })}
          </div>
          <div class="minilabels">
            {dates.map((d) => (
              <span key={d}>{dayName(weekday(d)).slice(0, 1)}</span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
