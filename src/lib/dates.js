// Date and time helpers. Everything runs on India time (Asia/Kolkata),
// whatever time zone the phone or TV is set to.

export const TZ = 'Asia/Kolkata';

function partsOf(now, opts) {
  const out = {};
  for (const p of new Intl.DateTimeFormat('en-GB', { timeZone: TZ, ...opts }).formatToParts(now)) {
    out[p.type] = p.value;
  }
  return out;
}

/** Today's date in India as YYYY-MM-DD. */
export function todayKey(now = new Date()) {
  const p = partsOf(now, { year: 'numeric', month: '2-digit', day: '2-digit' });
  return `${p.year}-${p.month}-${p.day}`;
}

/** Minutes since midnight in India (0..1439). */
export function nowMinutes(now = new Date()) {
  const p = partsOf(now, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
  return (Number(p.hour) % 24) * 60 + Number(p.minute);
}

function toUTC(key) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/** 0 = Sunday ... 6 = Saturday */
export function weekday(key) {
  return toUTC(key).getUTCDay();
}

export function addDays(key, n) {
  const d = toUTC(key);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function daysBetween(a, b) {
  return Math.round((toUTC(b) - toUTC(a)) / 86400000);
}

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DAY_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function dayName(i, long = false) {
  return (long ? DAY_LONG : DAY_NAMES)[i];
}

/** "Mon, 7 Dec" */
export function prettyDate(key, long = false) {
  const d = toUTC(key);
  const w = long ? DAY_LONG[d.getUTCDay()] : DAY_NAMES[d.getUTCDay()];
  return `${w}, ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
}

/** "21:45" -> 1305 */
export function parseTime(t) {
  const [h, m] = String(t || '0:0').split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** 1305 -> "9:45 pm" */
export function fmtTime(min) {
  const m = ((min % 1440) + 1440) % 1440;
  const h = Math.floor(m / 60);
  const mm = String(m % 60).padStart(2, '0');
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${mm} ${suffix}`;
}

/** 754 seconds -> "12 min" */
export function fmtMinutes(seconds) {
  return `${Math.max(0, Math.round(seconds / 60))} min`;
}
