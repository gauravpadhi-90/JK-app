// A friendly cartoon girl, drawn in SVG and posed by joint angles, to show
// the yoga steps. Each step is a "frame": where the hips are and which way the
// body, head, arms (upper, fore) and legs (thigh, shin) point, in degrees
// (0 = right, 90 = down, -90 = up). `view` is 'front' or 'side'; a side view
// faces right unless `dir` is -1. Moving from one frame to the next is drawn
// by blending the two (see blendFrames).

const L = { torso: 58, neck: 6, head: 20, upper: 31, fore: 29, thigh: 44, shin: 42 };
export const GROUND = 262;

const rad = (d) => (d * Math.PI) / 180;
const step = (p, a, len) => [p[0] + Math.cos(rad(a)) * len, p[1] + Math.sin(rad(a)) * len];
const r1 = (n) => Math.round(n * 10) / 10;
const pt = (p) => `${r1(p[0])} ${r1(p[1])}`;
const unit = (a) => [Math.cos(rad(a)), Math.sin(rad(a))];

export const SKIN = '#c98d5d';
const SKIN_BACK = '#a8703f';
const HAIR = '#2b1b14';
const PANTS = '#3c4687';
const PANTS_BACK = '#2b3366';

function shade(hex, amount) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || '');
  if (!m) return '#6b4b3a';
  const n = parseInt(m[1], 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * (1 - amount)))).toString(16).padStart(2, '0');
  return `#${ch(n >> 16)}${ch((n >> 8) & 255)}${ch(n & 255)}`;
}

/** Where every joint is for a frame. */
export function joints(f) {
  const front = f.view === 'front';
  const hip = f.hip;
  const shoulder = step(hip, f.torso, L.torso);
  const headDir = f.head ?? f.torso;
  const neckTop = step(shoulder, headDir, L.neck);
  const head = step(shoulder, headDir, L.neck + L.head);
  // In a front view the arms and legs start a little to each side.
  const side = unit(f.torso + 90); // to the viewer's right when upright
  const off = (p, k) => (front ? [p[0] + side[0] * k, p[1] + side[1] * k] : p);
  // The hips stay level when she bends sideways.
  const offLeg = (p, k) => (front ? [p[0] + k, p[1]] : p);
  const limb = (from, [a1, a2], l1, l2) => {
    const mid = step(from, a1, l1);
    return [from, mid, step(mid, a2, l2)];
  };
  return {
    hip,
    shoulder,
    neckTop,
    head,
    headDir,
    armA: limb(off(shoulder, -13), f.armA, L.upper, L.fore),
    armB: limb(off(shoulder, 13), f.armB, L.upper, L.fore),
    legA: limb(offLeg(hip, -8), f.legA, L.thigh, L.shin),
    legB: limb(offLeg(hip, 8), f.legB, L.thigh, L.shin),
  };
}

const ANGLE_KEYS = ['torso', 'head'];
const LIMBS = ['armA', 'armB', 'legA', 'legB'];

function lerpAngle(a, b, t) {
  const d = ((((b - a) % 360) + 540) % 360) - 180;
  return a + d * t;
}

/** A frame part of the way (t from 0 to 1) from `a` to `b`. */
export function blendFrames(a, b, t) {
  if (!a) return b;
  const out = { ...b };
  out.hip = [a.hip[0] + (b.hip[0] - a.hip[0]) * t, a.hip[1] + (b.hip[1] - a.hip[1]) * t];
  for (const k of ANGLE_KEYS) {
    const av = a[k] ?? a.torso;
    const bv = b[k] ?? b.torso;
    out[k] = lerpAngle(av, bv, t);
  }
  for (const k of LIMBS) out[k] = [lerpAngle(a[k][0], b[k][0], t), lerpAngle(a[k][1], b[k][1], t)];
  out.curve = (a.curve || 0) + ((b.curve || 0) - (a.curve || 0)) * t;
  out.look = (a.look || 0) + ((b.look || 0) - (a.look || 0)) * t;
  out.headView = t < 0.5 ? a.headView : b.headView;
  // Switch view half-way, so a turn reads as a turn.
  out.view = t < 0.5 ? a.view : b.view;
  out.dir = t < 0.5 ? a.dir : b.dir;
  out.face = t < 0.5 ? a.face : b.face;
  return out;
}

function polyline(points, color, width) {
  return `<path d="M${points.map(pt).join(' L')}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

function arm(points, skin, sleeve) {
  const [s, e] = points;
  const cuff = [s[0] + (e[0] - s[0]) * 0.45, s[1] + (e[1] - s[1]) * 0.45];
  return (
    polyline(points, skin, 11) +
    polyline([s, cuff], sleeve, 15) +
    `<circle cx="${r1(points[2][0])}" cy="${r1(points[2][1])}" r="7" fill="${skin}"/>`
  );
}

function leg(points, pants, skin) {
  return polyline(points, pants, 15) + `<circle cx="${r1(points[2][0])}" cy="${r1(points[2][1])}" r="8" fill="${skin}"/>`;
}

function headSvg(j, f, look) {
  const r = L.head;
  const c = j.head;
  const front = (f.headView || f.view) === 'front';
  const dir = f.dir === -1 ? -1 : 1;
  // `look` turns the face up (+) or down (-) without moving the head.
  const up = unit(j.headDir + (front ? 0 : dir === -1 ? f.look || 0 : -(f.look || 0)));
  // `fw` = the way the face looks (side view); `sd` = across the face (front view).
  const fw = dir > 0 ? [-up[1], up[0]] : [up[1], -up[0]];
  const sd = [-up[1], up[0]];
  const at = (u, s) => [c[0] + up[0] * u * r + (front ? sd : fw)[0] * s * r, c[1] + up[1] * u * r + (front ? sd : fw)[1] * s * r];
  let s = '';
  if (look.simple) {
    return `<circle cx="${r1(c[0])}" cy="${r1(c[1])}" r="${r}" fill="${look.skin}"/>`;
  }
  // Hair behind, then the face.
  if (front) {
    const hc = at(0.12, 0);
    s += `<circle cx="${r1(hc[0])}" cy="${r1(hc[1])}" r="${r1(r * 1.06)}" fill="${HAIR}"/>`;
    if (look.hair === 'buns') {
      for (const k of [-1, 1]) {
        const b = at(0.62, 0.86 * k);
        s += `<circle cx="${r1(b[0])}" cy="${r1(b[1])}" r="${r1(r * 0.36)}" fill="${HAIR}"/>`;
      }
    } else {
      const b = at(0.3, 1.0);
      s += `<ellipse cx="${r1(b[0])}" cy="${r1(b[1])}" rx="${r1(r * 0.32)}" ry="${r1(r * 0.5)}" fill="${HAIR}"/>`;
    }
    const fc = at(-0.08, 0);
    s += `<circle cx="${r1(fc[0])}" cy="${r1(fc[1])}" r="${r1(r * 0.9)}" fill="${look.skin}"/>`;
    const fringe = at(0.55, 0);
    s += `<ellipse cx="${r1(fringe[0])}" cy="${r1(fringe[1])}" rx="${r1(r * 0.78)}" ry="${r1(r * 0.34)}" fill="${HAIR}" transform="rotate(${r1(Math.atan2(up[1], up[0]) * (180 / Math.PI) + 90)} ${r1(fringe[0])} ${r1(fringe[1])})"/>`;
  } else {
    const hc = at(0.1, -0.16);
    s += `<circle cx="${r1(hc[0])}" cy="${r1(hc[1])}" r="${r1(r * 1.05)}" fill="${HAIR}"/>`;
    if (look.hair === 'buns') {
      const b = at(0.9, -0.42);
      s += `<circle cx="${r1(b[0])}" cy="${r1(b[1])}" r="${r1(r * 0.4)}" fill="${HAIR}"/>`;
    } else {
      const b = at(0.25, -1.12);
      const ang = Math.atan2(b[1] - c[1], b[0] - c[0]) * (180 / Math.PI);
      s += `<ellipse cx="${r1(b[0])}" cy="${r1(b[1])}" rx="${r1(r * 0.5)}" ry="${r1(r * 0.28)}" fill="${HAIR}" transform="rotate(${r1(ang)} ${r1(b[0])} ${r1(b[1])})"/>`;
    }
    const fc = at(-0.06, 0.14);
    s += `<circle cx="${r1(fc[0])}" cy="${r1(fc[1])}" r="${r1(r * 0.88)}" fill="${look.skin}"/>`;
    const fringe = at(0.6, 0.15);
    s += `<ellipse cx="${r1(fringe[0])}" cy="${r1(fringe[1])}" rx="${r1(r * 0.7)}" ry="${r1(r * 0.3)}" fill="${HAIR}" transform="rotate(${r1(Math.atan2(up[1], up[0]) * (180 / Math.PI) + 90)} ${r1(fringe[0])} ${r1(fringe[1])})"/>`;
  }
  // Face
  const face = f.face || 'smile';
  const eyes = front ? [at(0.08, -0.34), at(0.08, 0.34)] : [at(0.1, 0.5)];
  for (const e of eyes) {
    if (face === 'calm') {
      const a = [e[0] - sd[0] * 3.5, e[1] - sd[1] * 3.5];
      const b = [e[0] + sd[0] * 3.5, e[1] + sd[1] * 3.5];
      const m = [e[0] - up[0] * 2.5, e[1] - up[1] * 2.5];
      s += `<path d="M${pt(a)} Q${pt(m)} ${pt(b)}" fill="none" stroke="${HAIR}" stroke-width="2" stroke-linecap="round"/>`;
    } else {
      s += `<circle cx="${r1(e[0])}" cy="${r1(e[1])}" r="2.6" fill="${HAIR}"/>`;
    }
  }
  const cheeks = front ? [at(-0.22, -0.5), at(-0.22, 0.5)] : [at(-0.18, 0.36)];
  for (const k of cheeks) s += `<circle cx="${r1(k[0])}" cy="${r1(k[1])}" r="3.6" fill="#ff8f8f" opacity="0.55"/>`;
  const mouth = front ? at(-0.4, 0) : at(-0.36, 0.62);
  if (face === 'roar') {
    s += `<ellipse cx="${r1(mouth[0])}" cy="${r1(mouth[1])}" rx="5" ry="6.5" fill="#5a1f1a" transform="rotate(${r1(Math.atan2(up[1], up[0]) * (180 / Math.PI) + 90)} ${r1(mouth[0])} ${r1(mouth[1])})"/>`;
    const tongue = [mouth[0] - up[0] * 4, mouth[1] - up[1] * 4];
    s += `<circle cx="${r1(tongue[0])}" cy="${r1(tongue[1])}" r="3.3" fill="#ff7b8a"/>`;
  } else {
    const w = front ? 5.5 : 4;
    const a = [mouth[0] - sd[0] * w, mouth[1] - sd[1] * w];
    const b = [mouth[0] + sd[0] * w, mouth[1] + sd[1] * w];
    const m = [mouth[0] - up[0] * 4, mouth[1] - up[1] * 4];
    s += `<path d="M${pt(a)} Q${pt(m)} ${pt(b)}" fill="none" stroke="#6b2a1f" stroke-width="2.2" stroke-linecap="round"/>`;
  }
  return s;
}

function torsoSvg(j, f, color) {
  const u = unit(f.torso);
  const start = [j.hip[0] + u[0] * 4, j.hip[1] + u[1] * 4];
  const width = f.view === 'front' ? 34 : 28;
  if (f.curve) {
    const mx = (start[0] + j.shoulder[0]) / 2;
    const my = (start[1] + j.shoulder[1]) / 2;
    const n = [-u[1], u[0]];
    const back = f.dir === -1 ? n : [-n[0], -n[1]];
    const c = [mx + back[0] * f.curve, my + back[1] * f.curve];
    return `<path d="M${pt(start)} Q${pt(c)} ${pt(j.shoulder)}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
  }
  return polyline([start, j.shoulder], color, width);
}

/** The girl's body for a frame (no mat or arrows). `look` sets the colours. */
export function bodySvg(f, look) {
  const j = joints(f);
  const front = f.view === 'front';
  const behind = new Set(f.behind || (front ? [] : ['armA', 'legA']));
  const skinB = look.simple ? look.skin : front ? look.skin : SKIN_BACK;
  const pantsB = look.simple ? look.pants : front ? look.pants : PANTS_BACK;
  const shirtB = look.simple ? look.shirt : front ? look.shirt : shade(look.shirt, 0.22);
  let back = '';
  let fore = '';
  const put = (name, svg) => (behind.has(name) ? (back += svg) : (fore += svg));
  // Legs first (both behind the shirt in a front view).
  if (front) {
    back += leg(j.legA, look.pants, look.skin) + leg(j.legB, look.pants, look.skin);
  } else {
    put('legA', leg(j.legA, pantsB, skinB));
    put('legB', leg(j.legB, look.pants, look.skin));
  }
  put('armA', arm(j.armA, behind.has('armA') ? skinB : look.skin, behind.has('armA') ? shirtB : look.shirt));
  // In a side view, the near arm raised overhead passes in front of the ear.
  const upB = !front && !behind.has('armB') && ((((f.armB[0] % 360) + 360) % 360) > 220 && (((f.armB[0] % 360) + 360) % 360) < 320);
  const armBSvg = arm(j.armB, behind.has('armB') ? skinB : look.skin, behind.has('armB') ? shirtB : look.shirt);
  if (!upB) put('armB', armBSvg);
  let s = back;
  s += `<circle cx="${r1(j.hip[0])}" cy="${r1(j.hip[1])}" r="${front ? 17 : 15}" fill="${look.pants}"/>`;
  s += torsoSvg(j, f, look.shirt);
  s += fore;
  // The head goes on top, so arms raised beside it never hide her face.
  s += polyline([j.shoulder, j.neckTop], look.skin, 11);
  s += headSvg(j, f, look);
  if (upB) s += armBSvg;
  return s;
}

/** Points that show a movement: hands, feet and head, before and after. */
function moves(prev, cur) {
  if (!prev) return [];
  const a = joints(prev);
  const b = joints(cur);
  const list = [
    [a.armA[2], b.armA[2]],
    [a.armB[2], b.armB[2]],
    [a.legA[2], b.legA[2]],
    [a.legB[2], b.legB[2]],
    [a.head, b.head],
  ].map(([p, q]) => ({ p, q, d: Math.hypot(q[0] - p[0], q[1] - p[1]) }));
  return list
    .filter((m) => m.d > 22)
    .sort((x, y) => y.d - x.d)
    .slice(0, 2)
    .map((m) => ({ ...m, hip: b.hip }));
}

function arrowSvg(m, color) {
  const { p, q, d, hip } = m;
  const mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let n = [-(q[1] - p[1]) / d, (q[0] - p[0]) / d];
  // Bend away from the body.
  if ((mid[0] - hip[0]) * n[0] + (mid[1] - hip[1]) * n[1] < 0) n = [-n[0], -n[1]];
  const c = [mid[0] + n[0] * d * 0.28, mid[1] + n[1] * d * 0.28];
  const start = [p[0] + (c[0] - p[0]) * 0.18, p[1] + (c[1] - p[1]) * 0.18];
  const back = Math.hypot(q[0] - c[0], q[1] - c[1]);
  const tip = [q[0] - ((q[0] - c[0]) / back) * 12, q[1] - ((q[1] - c[1]) / back) * 12];
  const t = [(tip[0] - c[0]) / Math.hypot(tip[0] - c[0], tip[1] - c[1]), (tip[1] - c[1]) / Math.hypot(tip[0] - c[0], tip[1] - c[1])];
  const left = [tip[0] - t[0] * 12 - t[1] * 8, tip[1] - t[1] * 12 + t[0] * 8];
  const right = [tip[0] - t[0] * 12 + t[1] * 8, tip[1] - t[1] * 12 - t[0] * 8];
  return (
    `<path d="M${pt(start)} Q${pt(c)} ${pt([tip[0] - t[0] * 8, tip[1] - t[1] * 8])}" fill="none" stroke="${color}" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 9"/>` +
    `<polygon points="${pt(tip)} ${pt(left)} ${pt(right)}" fill="${color}"/>`
  );
}

/** Her shirt colour and hair: Jaisvi a ponytail, Kayra a bun (or as set). */
export function kidLook(kid) {
  return { color: kid?.color || '#ff7a59', hair: kid?.hair || (kid?.id === 'kayra' ? 'buns' : 'pony') };
}

const GHOST = { skin: '#ddd5c8', shirt: '#ddd5c8', pants: '#ddd5c8', simple: true };

/**
 * One picture (300 x 300) of the girl in a frame, on a mat. Options: `color`
 * (her shirt), `hair` ('pony' or 'buns'), `mirror` (the other side), `prev`
 * (the frame before: shown faint, with arrows for what moved), `label`.
 */
export function kidSvg(f, { color = '#ff7a59', hair = 'pony', mirror = false, prev = null, label = '', mat = '#7fd1c4' } = {}) {
  const look = { skin: SKIN, shirt: color, pants: PANTS, hair };
  let s = `<rect x="22" y="${GROUND + 1}" width="256" height="12" rx="6" fill="${mat}"/>`;
  s += `<rect x="22" y="${GROUND + 9}" width="256" height="4" rx="2" fill="${shade(mat, 0.25)}"/>`;
  let g = '';
  if (prev) {
    g += `<g opacity="0.55">${bodySvg(prev, GHOST)}</g>`;
    for (const m of moves(prev, f)) g += arrowSvg(m, '#ff9f1c');
  }
  g += `<g class="kid">${bodySvg(f, look)}</g>`;
  s += mirror ? `<g transform="translate(300 0) scale(-1 1)">${g}</g>` : g;
  return `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">${s}</svg>`;
}
