// A new A4 worksheet page for each girl every day, as in the growth plan:
// pictures to remember at the top (she looks, folds the strip back), picture
// tasks she does alone, and at the end she circles the pictures she saw.
// The same girl and date always give the same page.

import { PICTURES, rng } from './memory.js';
import { dayNumber } from './daily.js';
import { prettyDate } from './dates.js';

const W = 2100; // tenths of a millimetre: an A4 page
const H = 2970;
const INK = '#2b2b2b';
const SOFT = '#8e98a3';
const FRAME = '#dfe3e8';
const FONT = "'Baloo 2', 'Arial Rounded MT Bold', Arial, sans-serif";

export const SIGNS = [
  ['✏️', 'trace or draw'],
  ['🖍️', 'colour'],
  ['⭕', 'circle'],
  ['👀', 'look and remember'],
];

export const LETTERS = [
  ['A', '🍎', 'Apple'], ['B', '⚽', 'Ball'], ['C', '🐱', 'Cat'], ['D', '🐶', 'Dog'], ['E', '🐘', 'Elephant'],
  ['F', '🐟', 'Fish'], ['G', '🍇', 'Grapes'], ['H', '🏠', 'House'], ['I', '🍦', 'Ice cream'], ['J', '🧥', 'Jacket'],
  ['K', '🔑', 'Key'], ['L', '🦁', 'Lion'], ['M', '🌙', 'Moon'], ['N', '👃', 'Nose'], ['O', '🍊', 'Orange'],
  ['P', '🐷', 'Pig'], ['Q', '👸', 'Queen'], ['R', '🌈', 'Rainbow'], ['S', '⭐', 'Star'], ['T', '🌳', 'Tree'],
  ['U', '☂️', 'Umbrella'], ['V', '🎻', 'Violin'], ['W', '🍉', 'Watermelon'], ['X', '🎄', 'Xmas tree'],
  ['Y', '🪀', 'Yo-yo'], ['Z', '🦓', 'Zebra'],
];

// Line pictures on a 5 x 5 grid of dots, to copy.
export const DOT_PICTURES = [
  { name: 'house', lines: [[[0, 4], [0, 2], [2, 0], [4, 2], [4, 4], [0, 4]], [[0, 2], [4, 2]], [[2, 4], [2, 3]]] },
  { name: 'arrow', lines: [[[0, 2], [4, 2]], [[2, 0], [4, 2], [2, 4]]] },
  { name: 'boat', lines: [[[0, 3], [4, 3], [3, 4], [1, 4], [0, 3]], [[2, 3], [2, 0], [4, 2], [2, 2]]] },
  { name: 'kite', lines: [[[2, 0], [4, 2], [2, 4], [0, 2], [2, 0]], [[2, 0], [2, 4]], [[0, 2], [4, 2]]] },
  { name: 'fish', lines: [[[1, 2], [2, 1], [3, 1], [4, 2], [3, 3], [2, 3], [1, 2]], [[1, 2], [0, 1], [0, 3], [1, 2]]] },
  { name: 'cup', lines: [[[0, 1], [0, 4], [3, 4], [3, 1]], [[3, 2], [4, 2], [4, 3], [3, 3]]] },
  { name: 'rocket', lines: [[[2, 0], [3, 1], [3, 3], [1, 3], [1, 1], [2, 0]], [[1, 2], [0, 3], [1, 3]], [[3, 2], [4, 3], [3, 3]], [[1, 4], [2, 3], [3, 4]]] },
  { name: 'zigzag', lines: [[[0, 0], [1, 4], [2, 0], [3, 4], [4, 0]]] },
  { name: 'diamond', lines: [[[2, 0], [4, 2], [2, 4], [0, 2], [2, 0]], [[1, 1], [3, 1], [3, 3], [1, 3], [1, 1]]] },
  { name: 'tree', lines: [[[2, 0], [4, 3], [0, 3], [2, 0]], [[2, 3], [2, 4]]] },
  { name: 'tent', lines: [[[0, 4], [2, 0], [4, 4], [0, 4]], [[2, 0], [2, 4]]] },
  { name: 'letter E', lines: [[[3, 0], [0, 0], [0, 4], [3, 4]], [[0, 2], [2, 2]]] },
];

const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const r = (n) => Math.round(n);

function hash(str) {
  let h = 2166136261;
  for (const ch of str) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pic(e, x, y, size) {
  return `<text x="${r(x)}" y="${r(y)}" font-size="${r(size)}" text-anchor="middle" dominant-baseline="central">${e}</text>`;
}

function text(t, x, y, size, { anchor = 'start', weight = 700, fill = INK } = {}) {
  return `<text x="${r(x)}" y="${r(y)}" font-size="${r(size)}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="${FONT}">${esc(t)}</text>`;
}

/** Big letters or numbers to trace: light grey with a dashed outline. */
function trace(t, x, y, size, { anchor = 'middle', spacing = 0 } = {}) {
  return `<text x="${r(x)}" y="${r(y)}" font-size="${r(size)}" font-weight="800" text-anchor="${anchor}" letter-spacing="${spacing}" font-family="${FONT}" fill="#eceff2" stroke="${SOFT}" stroke-width="5" stroke-dasharray="16 11" stroke-linejoin="round">${esc(t)}</text>`;
}

function box(x, y, w, h, sign) {
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="44" fill="none" stroke="${FRAME}" stroke-width="7"/>`;
  if (sign) {
    s += `<circle cx="${x + 34}" cy="${y + 30}" r="52" fill="#fff" stroke="${FRAME}" stroke-width="7"/>`;
    s += pic(sign, x + 34, y + 33, 58);
  }
  return s;
}

// ---------- a maze ----------

export function makeMaze(cols, rows, rand) {
  const right = Array.from({ length: rows }, () => Array(cols).fill(true));
  const down = Array.from({ length: rows }, () => Array(cols).fill(true));
  const seen = Array.from({ length: rows }, () => Array(cols).fill(false));
  const stack = [[0, 0]];
  seen[0][0] = true;
  while (stack.length) {
    const [c, rw] = stack[stack.length - 1];
    const next = [
      [c + 1, rw],
      [c - 1, rw],
      [c, rw + 1],
      [c, rw - 1],
    ].filter(([x, y]) => x >= 0 && y >= 0 && x < cols && y < rows && !seen[y][x]);
    if (!next.length) {
      stack.pop();
      continue;
    }
    const [x, y] = next[Math.floor(rand() * next.length)];
    if (x === c + 1) right[rw][c] = false;
    else if (x === c - 1) right[rw][x] = false;
    else if (y === rw + 1) down[rw][c] = false;
    else down[y][c] = false;
    seen[y][x] = true;
    stack.push([x, y]);
  }
  return { cols, rows, right, down };
}

/** True when every cell can be reached from the first (used by the tests). */
export function mazeConnected(m) {
  const seen = new Set(['0,0']);
  const todo = [[0, 0]];
  while (todo.length) {
    const [c, rw] = todo.pop();
    const go = (x, y) => {
      const k = `${x},${y}`;
      if (!seen.has(k)) {
        seen.add(k);
        todo.push([x, y]);
      }
    };
    if (c + 1 < m.cols && !m.right[rw][c]) go(c + 1, rw);
    if (c > 0 && !m.right[rw][c - 1]) go(c - 1, rw);
    if (rw + 1 < m.rows && !m.down[rw][c]) go(c, rw + 1);
    if (rw > 0 && !m.down[rw - 1][c]) go(c, rw - 1);
  }
  return seen.size === m.cols * m.rows;
}

function mazeSvg(m, x, y, w, h, { start, goal, stroke }) {
  const cell = Math.min(w / m.cols, (h - 180) / m.rows);
  const mw = cell * m.cols;
  const mh = cell * m.rows;
  const ox = x + (w - mw) / 2;
  const oy = y + 90 + (h - 180 - mh) / 2;
  const seg = (x1, y1, x2, y2) => `M${r(x1)} ${r(y1)}L${r(x2)} ${r(y2)}`;
  let d = '';
  d += seg(ox + cell, oy, ox + mw, oy); // top, open over the first cell
  d += seg(ox, oy + mh, ox + mw - cell, oy + mh); // bottom, open under the last cell
  d += seg(ox, oy, ox, oy + mh);
  d += seg(ox + mw, oy, ox + mw, oy + mh);
  for (let rw = 0; rw < m.rows; rw++) {
    for (let c = 0; c < m.cols; c++) {
      const cx = ox + c * cell;
      const cy = oy + rw * cell;
      if (c < m.cols - 1 && m.right[rw][c]) d += seg(cx + cell, cy, cx + cell, cy + cell);
      if (rw < m.rows - 1 && m.down[rw][c]) d += seg(cx, cy + cell, cx + cell, cy + cell);
    }
  }
  let s = `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${stroke}" stroke-linecap="round"/>`;
  s += pic(start, ox + cell / 2, oy - 48, 84);
  s += pic(goal, ox + mw - cell / 2, oy + mh + 50, 84);
  return s;
}

const MAZE_ENDS = [
  ['🐰', '🥕'], ['🐝', '🌸'], ['🐶', '🏠'], ['🐭', '🧀'], ['🐒', '🍌'], ['🦋', '🌻'], ['🚗', '⛽'], ['🐟', '🐚'],
];

// ---------- outline shapes to colour ----------

function shape(kind, cx, cy, s) {
  const st = `fill="none" stroke="${INK}" stroke-width="8" stroke-linejoin="round"`;
  if (kind === 'star') {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? s * 0.45 : s;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push(`${r(cx + Math.cos(a) * rad)},${r(cy + Math.sin(a) * rad)}`);
    }
    return `<polygon points="${pts.join(' ')}" ${st}/>`;
  }
  if (kind === 'heart') {
    return `<path d="M${r(cx)} ${r(cy + s * 0.9)}C${r(cx - s * 1.35)} ${r(cy - s * 0.05)} ${r(cx - s * 0.62)} ${r(cy - s * 1.05)} ${r(cx)} ${r(cy - s * 0.42)}C${r(cx + s * 0.62)} ${r(cy - s * 1.05)} ${r(cx + s * 1.35)} ${r(cy - s * 0.05)} ${r(cx)} ${r(cy + s * 0.9)}Z" ${st}/>`;
  }
  if (kind === 'ball') {
    return `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(s * 0.85)}" ${st}/><path d="M${r(cx - s * 0.85)} ${r(cy)}Q${r(cx)} ${r(cy + s * 0.45)} ${r(cx + s * 0.85)} ${r(cy)}" ${st}/>`;
  }
  if (kind === 'house') {
    const w = s * 0.8;
    return `<polygon points="${r(cx - w)},${r(cy + s * 0.85)} ${r(cx - w)},${r(cy - s * 0.1)} ${r(cx)},${r(cy - s * 0.9)} ${r(cx + w)},${r(cy - s * 0.1)} ${r(cx + w)},${r(cy + s * 0.85)}" ${st}/><rect x="${r(cx - s * 0.2)}" y="${r(cy + s * 0.3)}" width="${r(s * 0.4)}" height="${r(s * 0.55)}" ${st}/>`;
  }
  if (kind === 'fish') {
    return `<ellipse cx="${r(cx + s * 0.15)}" cy="${r(cy)}" rx="${r(s * 0.7)}" ry="${r(s * 0.45)}" ${st}/><polygon points="${r(cx - s * 0.5)},${r(cy)} ${r(cx - s * 0.95)},${r(cy - s * 0.4)} ${r(cx - s * 0.95)},${r(cy + s * 0.4)}" ${st}/><circle cx="${r(cx + s * 0.5)}" cy="${r(cy - s * 0.1)}" r="${r(s * 0.07)}" fill="${INK}"/>`;
  }
  // flower
  let f = '';
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
    f += `<circle cx="${r(cx + Math.cos(a) * s * 0.55)}" cy="${r(cy + Math.sin(a) * s * 0.55)}" r="${r(s * 0.38)}" ${st}/>`;
  }
  return f + `<circle cx="${r(cx)}" cy="${r(cy)}" r="${r(s * 0.25)}" fill="#fff" stroke="${INK}" stroke-width="8"/>`;
}

const SHAPES = ['star', 'heart', 'ball', 'house', 'fish', 'flower'];

// ---------- the page ----------

/** What goes on a girl's page for a date (used to draw it and by the tests). */
export function worksheetContent(kid, date) {
  const n = Math.max(0, dayNumber(date));
  const rand = rng(hash(`${kid.id}|${date}`));
  const little = kid.worksheet === 'little';
  const out = { little, n };

  if (little) {
    const cycle = n % 10;
    if (cycle < 8) out.letters = LETTERS.slice(cycle * 3, cycle * 3 + 3);
    else {
      out.name = kid.name;
      const fromName = [...new Set(kid.name.toUpperCase().replace(/[^A-Z]/g, ''))];
      const pool = cycle === 8 ? ['Y', 'Z'] : fromName.slice(0, 3);
      out.letters = pool.map((L) => LETTERS.find((x) => x[0] === L)).filter(Boolean);
    }
  } else {
    out.traceName = n % 2 === 0;
  }

  // Pictures for the page; the memory pictures appear nowhere else.
  const letterPics = new Set((out.letters || []).map((l) => l[1]));
  const pics = shuffle(PICTURES.filter((p) => !letterPics.has(p.e)), rand);
  const memCount = little ? 2 : 4;
  out.memory = pics.slice(0, memCount);
  const distract = pics.slice(memCount, memCount * 2);
  out.recall = shuffle([...out.memory, ...distract], rand);
  const rest = pics.slice(memCount * 2);

  out.mazeEnds = MAZE_ENDS[n % MAZE_ENDS.length];
  out.maze = little
    ? { cols: Math.min(7, 4 + Math.floor(n / 4)), rows: Math.min(6, 4 + Math.floor(n / 5)) }
    : { cols: Math.min(12, 6 + Math.floor(n / 3)), rows: Math.min(10, 5 + Math.floor(n / 3)) };
  out.mazeData = makeMaze(out.maze.cols, out.maze.rows, rand);

  if (little) {
    out.join = rest.slice(0, 4);
    // Every picture's partner is on another row.
    let right = shuffle(out.join, rand);
    for (let tries = 0; tries < 30 && right.some((p, i) => p === out.join[i]); tries++) right = shuffle(out.join, rand);
    if (right.some((p, i) => p === out.join[i])) right = out.join.slice(1).concat(out.join.slice(0, 1));
    out.joinRight = right;
    out.shapes = [SHAPES[n % SHAPES.length], SHAPES[(n + 3) % SHAPES.length]];
    out.sizeOrder = [shuffle([0.55, 1, 0.75], rand), shuffle([0.55, 1, 0.75], rand)];
  } else {
    const max = Math.min(12, 7 + Math.floor(n / 4));
    const count = 3 + Math.floor(rand() * (max - 2));
    out.count = { pic: rest[0], n: count, choices: shuffle([count - 1, count, count + 1, count + 2].filter((x) => x > 0), rand) };
    if (out.count.choices.length < 4) out.count.choices.push(count + 3);
    const kinds = [shuffle(['AB', 'ABC'], rand)[0], shuffle(['AAB', 'ABB', 'ABC', 'AB'], rand)[0]];
    out.patterns = kinds.map((k, i) => {
      const items = rest.slice(2 + i * 3, 5 + i * 3);
      const unit = k.split('').map((ch) => items[ch.charCodeAt(0) - 65]);
      const seq = [];
      while (seq.length < 6) seq.push(unit[seq.length % unit.length]);
      return { kind: k, shown: seq.slice(0, 5), next: seq[5] };
    });
    out.dots = DOT_PICTURES[n % DOT_PICTURES.length];
  }
  return out;
}

/** The page as SVG markup, sized as A4 for printing. */
export function worksheetSvg(kid, date) {
  const c = worksheetContent(kid, date);
  let s = '';

  // Header
  s += text(`${kid.name}'s page`, 110, 180, 92, { weight: 800 });
  s += text(prettyDate(date), 1990, 180, 56, { anchor: 'end', weight: 700, fill: SOFT });
  s += text(SIGNS.map(([e, w]) => `${e} ${w}`).join('    '), 110, 255, 38, { weight: 600, fill: SOFT });

  // Look and remember, then fold the strip back
  s += box(100, 300, 1900, 300, '👀');
  const memSize = c.little ? 230 : 190;
  const step = 1650 / c.memory.length;
  c.memory.forEach((p, i) => (s += pic(p.e, 290 + step * (i + 0.5), 455, memSize)));
  s += `<line x1="60" y1="645" x2="2040" y2="645" stroke="${SOFT}" stroke-width="5" stroke-dasharray="26 18"/>`;
  s += text('fold back along this line', 1990, 700, 34, { anchor: 'end', weight: 600, fill: SOFT });

  if (c.little) {
    // Capital letters to trace, each with a picture
    s += box(100, 740, 1900, 640, '✏️');
    if (c.name) {
      s += trace(c.name.toUpperCase(), 1050, 1010, 250, { spacing: 30 });
      const colW = 1900 / Math.max(1, c.letters.length);
      c.letters.forEach(([L, e, word], i) => {
        const x = 100 + colW * (i + 0.5);
        s += trace(L, x - 110, 1290, 220);
        s += pic(e, x + 90, 1210, 120);
        s += text(word, x + 90, 1335, 42, { anchor: 'middle', fill: SOFT });
      });
    } else {
      const colW = 1900 / 3;
      c.letters.forEach(([L, e, word], i) => {
        const x = 100 + colW * (i + 0.5);
        s += trace(L, x, 1110, 380);
        s += pic(e, x, 1215, 130);
        s += text(word, x, 1340, 52, { anchor: 'middle' });
      });
    }

    // Maze and join the same pictures
    s += box(100, 1420, 960, 760, '✏️');
    s += mazeSvg(c.mazeData, 150, 1440, 860, 720, { start: c.mazeEnds[0], goal: c.mazeEnds[1], stroke: 14 });
    s += box(1100, 1420, 900, 760, '✏️');
    c.join.forEach((p, i) => {
      const y = 1540 + i * 170;
      s += pic(p.e, 1250, y, 120);
      s += `<circle cx="1355" cy="${y}" r="14" fill="${INK}"/>`;
      s += pic(c.joinRight[i].e, 1860, y, 120);
      s += `<circle cx="1755" cy="${y}" r="14" fill="${INK}"/>`;
    });

    // Colour the big one
    s += box(100, 2220, 1900, 360, '🖍️');
    c.shapes.forEach((kind, g) => {
      const gx = g === 0 ? 260 : 1210;
      c.sizeOrder[g].forEach((k, i) => (s += shape(kind, gx + 120 + i * 250, 2410, 125 * k)));
    });

    // Circle what you saw
    s += box(100, 2620, 1900, 300, '⭕');
    const rs = 1650 / c.recall.length;
    c.recall.forEach((p, i) => (s += pic(p.e, 290 + rs * (i + 0.5), 2770, 190)));
  } else {
    // Trace and write: her name or the numbers 1 to 10
    s += box(100, 740, 1900, 330, '✏️');
    if (c.traceName) {
      s += trace(kid.name, 280, 990, 230, { anchor: 'start', spacing: 24 });
      s += `<line x1="1170" y1="990" x2="1950" y2="990" stroke="${INK}" stroke-width="5"/>`;
      s += `<line x1="1170" y1="890" x2="1950" y2="890" stroke="${SOFT}" stroke-width="4" stroke-dasharray="16 12"/>`;
    } else {
      for (let i = 1; i <= 10; i++) s += trace(String(i), 160 + i * 172, 920, 150);
      for (let i = 1; i <= 10; i++) s += `<rect x="${r(160 + i * 172 - 62)}" y="950" width="124" height="96" rx="16" fill="none" stroke="${SOFT}" stroke-width="4" stroke-dasharray="12 10"/>`;
    }

    // Maze
    s += box(100, 1110, 1000, 860, '✏️');
    s += mazeSvg(c.mazeData, 160, 1130, 880, 820, { start: c.mazeEnds[0], goal: c.mazeEnds[1], stroke: 10 });

    // Count and circle the number
    s += box(1140, 1110, 860, 410, '⭕');
    const cells = shuffle(Array.from({ length: 12 }, (_, i) => i), rng(hash(`${kid.id}|${date}|count`))).slice(0, c.count.n);
    cells.forEach((k) => (s += pic(c.count.pic.e, 1295 + (k % 6) * 128, 1218 + Math.floor(k / 6) * 118, 92)));
    c.count.choices.forEach((v, i) => (s += text(String(v), 1300 + i * 190, 1475, 100, { anchor: 'middle', weight: 800 })));

    // What comes next?
    s += box(1140, 1560, 860, 410, '✏️');
    c.patterns.forEach((pt, row) => {
      const y = 1680 + row * 180;
      pt.shown.forEach((p, i) => (s += pic(p.e, 1290 + i * 112, y, 90)));
      s += `<rect x="1840" y="${y - 62}" width="124" height="124" rx="18" fill="none" stroke="${INK}" stroke-width="5" stroke-dasharray="14 10"/>`;
    });

    // Copy the picture on the dots
    s += box(100, 2010, 1900, 500, '✏️');
    const grid = (gx, gy, lines) => {
      let g = '';
      const sp = 95;
      if (lines) {
        for (const ln of lines) {
          g += `<polyline points="${ln.map(([a, b]) => `${gx + a * sp},${gy + b * sp}`).join(' ')}" fill="none" stroke="${INK}" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>`;
        }
      }
      for (let a = 0; a < 5; a++) for (let b = 0; b < 5; b++) g += `<circle cx="${gx + a * sp}" cy="${gy + b * sp}" r="13" fill="${INK}"/>`;
      return g;
    };
    s += grid(330, 2070, c.dots.lines);
    s += text('→', 1050, 2310, 150, { anchor: 'middle', weight: 800, fill: SOFT });
    s += grid(1390, 2070, null);

    // Circle what you saw
    s += box(100, 2550, 1900, 370, '⭕');
    const rs = 1700 / c.recall.length;
    c.recall.forEach((p, i) => (s += pic(p.e, 250 + rs * (i + 0.5), 2735, 160)));
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="210mm" height="297mm" font-family="${FONT}" role="img" aria-label="${esc(kid.name)}'s worksheet for ${esc(prettyDate(date))}"><rect width="${W}" height="${H}" fill="#fff"/>${s}</svg>`;
}
