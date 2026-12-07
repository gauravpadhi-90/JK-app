// Yoga pose of the day: a set of gentle poses that are safe for young
// children (no headstands, shoulder stands, deep back bends or forced
// stretching), each with short spoken steps and a simple drawn figure.

import { dayNumber } from './daily.js';

// ---------- drawing a figure ----------
// A figure is a hip point plus directions (degrees, screen style: 0 = right,
// 90 = down, -90 = up) for the body, head, arms (upper, fore) and legs
// (thigh, shin). Arm and leg "a" is drawn behind, "b" in front.

const L = { torso: 62, neck: 6, head: 16, upper: 34, fore: 32, thigh: 46, shin: 44 };
const GROUND = 262;

const rad = (d) => (d * Math.PI) / 180;
const step = (p, angle, len) => [p[0] + Math.cos(rad(angle)) * len, p[1] + Math.sin(rad(angle)) * len];

function joints(f) {
  const hip = f.hip;
  const shoulder = step(hip, f.torso, L.torso);
  const head = step(shoulder, f.head ?? f.torso, L.neck + L.head);
  const limb = (from, [a1, a2], l1, l2) => {
    const mid = step(from, a1, l1);
    return [from, mid, step(mid, a2, l2)];
  };
  return {
    hip,
    shoulder,
    head,
    armA: limb(shoulder, f.armA, L.upper, L.fore),
    armB: limb(shoulder, f.armB, L.upper, L.fore),
    legA: limb(hip, f.legA, L.thigh, L.shin),
    legB: limb(hip, f.legB, L.thigh, L.shin),
  };
}

const r1 = (n) => Math.round(n * 10) / 10;
const path = (pts) => 'M' + pts.map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' L');

/** SVG markup (300 x 300) for a figure. `mirror` flips it for the other side. */
export function figureSvg(f, { color = '#ff7a59', back = '#c2410c', mirror = false, label = '' } = {}) {
  const j = joints(f);
  let torso;
  if (f.curve) {
    // A rounded or dipped back (cat and cow).
    const mx = (j.hip[0] + j.shoulder[0]) / 2;
    const my = (j.hip[1] + j.shoulder[1]) / 2 - f.curve;
    torso = `M${r1(j.hip[0])} ${r1(j.hip[1])} Q${r1(mx)} ${r1(my)} ${r1(j.shoulder[0])} ${r1(j.shoulder[1])}`;
  } else {
    torso = path([j.hip, j.shoulder]);
  }
  const g = mirror ? ' transform="translate(300 0) scale(-1 1)"' : '';
  return (
    `<svg viewBox="0 0 300 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${label}">` +
    `<ellipse cx="150" cy="${GROUND + 6}" rx="118" ry="10" fill="rgba(0,0,0,0.12)"/>` +
    `<line x1="20" y1="${GROUND + 2}" x2="280" y2="${GROUND + 2}" stroke="rgba(0,0,0,0.18)" stroke-width="3" stroke-linecap="round"/>` +
    `<g${g} fill="none" stroke-linecap="round" stroke-linejoin="round">` +
    `<path d="${path(j.legA)}" stroke="${back}" stroke-width="14"/>` +
    `<path d="${path(j.armA)}" stroke="${back}" stroke-width="12"/>` +
    `<path d="${torso}" stroke="${color}" stroke-width="22"/>` +
    `<path d="${path(j.legB)}" stroke="${color}" stroke-width="14"/>` +
    `<path d="${path(j.armB)}" stroke="${color}" stroke-width="12"/>` +
    `<circle cx="${r1(j.head[0])}" cy="${r1(j.head[1])}" r="${L.head}" fill="${color}" stroke="none"/>` +
    (f.roar ? `<text x="${r1(j.head[0] + 26)}" y="${r1(j.head[1] - 18)}" font-size="22" font-weight="800" fill="${back}" stroke="none" font-family="sans-serif">ROAR!</text>` : '') +
    `</g></svg>`
  );
}

// ---------- the poses ----------

export const POSES = [
  {
    id: 'mountain', name: 'Mountain', sanskrit: 'Tadasana', breaths: 5, sides: false,
    steps: ['Stand tall with your feet together.', 'Arms by your sides, shoulders soft.', 'Grow tall and still like a mountain.'],
    fig: { hip: [150, 172], torso: -90, armA: [106, 98], armB: [74, 82], legA: [94, 91], legB: [86, 89] },
  },
  {
    id: 'tree', name: 'Tree', sanskrit: 'Vrikshasana', breaths: 4, sides: true,
    steps: ['Stand tall on one leg.', 'Put the other foot on the side of your leg, not on the knee.', 'Hands together at your chest. Be a still, tall tree.'],
    fig: { hip: [150, 172], torso: -90, armA: [120, -50], armB: [60, -130], legA: [128, 52], legB: [90, 90] },
  },
  {
    id: 'star', name: 'Star', sanskrit: 'Utthita Tadasana', breaths: 4, sides: false,
    steps: ['Step your feet wide apart.', 'Stretch your arms out wide and high.', 'Shine like a big star!'],
    fig: { hip: [150, 181], torso: -90, armA: [-155, -155], armB: [-25, -25], legA: [116, 116], legB: [64, 64] },
  },
  {
    id: 'chair', name: 'Chair', sanskrit: 'Utkatasana', breaths: 4, sides: false,
    steps: ['Feet together. Bend your knees as if you are sitting on a chair.', 'Reach your arms up high.', 'Hold still. Can you see your toes?'],
    fig: { hip: [126, 203], torso: -62, head: -66, armA: [-84, -86], armB: [-78, -80], legA: [24, 101], legB: [18, 99] },
  },
  {
    id: 'warrior1', name: 'Warrior 1', sanskrit: 'Virabhadrasana I', breaths: 4, sides: true,
    steps: ['Step one foot far back.', 'Bend your front knee over your ankle.', 'Reach both arms up high. Strong like a warrior!'],
    fig: { hip: [150, 206], torso: -90, armA: [-97, -96], armB: [-87, -86], legA: [140, 140], legB: [15, 90] },
  },
  {
    id: 'warrior2', name: 'Warrior 2', sanskrit: 'Virabhadrasana II', breaths: 4, sides: true,
    steps: ['Step your feet wide apart.', 'Turn one foot out and bend that knee.', 'Arms out straight. Look over your front hand.'],
    fig: { hip: [150, 196], torso: -90, armA: [180, 180], armB: [0, 0], legA: [133, 133], legB: [28, 90] },
  },
  {
    id: 'triangle', name: 'Triangle', sanskrit: 'Trikonasana', breaths: 4, sides: true,
    steps: ['Feet wide apart, arms out.', 'Reach over and down to your leg.', 'Your other arm reaches up to the sky.'],
    fig: { hip: [150, 184], torso: -22, head: -14, armA: [-80, -80], armB: [100, 100], legA: [120, 120], legB: [60, 60] },
  },
  {
    id: 'airplane', name: 'Airplane', sanskrit: 'Virabhadrasana III', breaths: 3, sides: true,
    steps: ['Stand on one leg.', 'Lean forward and lift the other leg behind you.', 'Arms out like wings. Fly!'],
    fig: { hip: [140, 172], torso: -6, head: -8, armA: [165, 165], armB: [155, 160], legA: [176, 176], legB: [90, 90] },
  },
  {
    id: 'flamingo', name: 'Flamingo', sanskrit: 'Vrksasana variation', breaths: 4, sides: true,
    steps: ['Stand on one leg.', 'Lift the other knee up high.', 'Arms out in front to help you balance.'],
    fig: { hip: [146, 172], torso: -90, armA: [-4, -2], armB: [2, 4], legA: [-2, 92], legB: [90, 90] },
  },
  {
    id: 'sidestretch', name: 'Moon stretch', sanskrit: 'Ardha Chandrasana (standing)', breaths: 3, sides: true,
    steps: ['Stand tall, arms up, palms together.', 'Gently bend to one side like a moon.', 'Breathe and come back up slowly.'],
    fig: { hip: [150, 172], torso: -72, head: -66, armA: [-62, -54], armB: [-54, -46], legA: [93, 91], legB: [87, 89] },
  },
  {
    id: 'ragdoll', name: 'Rag doll', sanskrit: 'Uttanasana (soft knees)', breaths: 4, sides: false,
    steps: ['Feet apart, knees soft.', 'Fold forward and let your arms hang.', 'Swing gently like a floppy rag doll.'],
    fig: { hip: [150, 174], torso: 55, head: 72, armA: [92, 172], armB: [88, 168], legA: [97, 88], legB: [93, 86] },
  },
  {
    id: 'catcow', name: 'Cat and cow', sanskrit: 'Marjaryasana and Bitilasana', breaths: 5, sides: false,
    inCue: 'Breathe in. Cow, look up!', outCue: 'Breathe out. Cat, round your back!',
    steps: ['Come onto your hands and knees.', 'Breathe in: tummy down, look up like a cow. Moo!', 'Breathe out: round your back like a cat.'],
    fig: { hip: [190, 216], torso: 199, head: 212, curve: -10, armA: [92, 92], armB: [88, 88], legA: [90, 0], legB: [88, 0] },
    alt: { hip: [190, 216], torso: 199, head: 150, curve: 20, armA: [92, 92], armB: [88, 88], legA: [90, 0], legB: [88, 0] },
  },
  {
    id: 'downdog', name: 'Downward dog', sanskrit: 'Adho Mukha Svanasana', breaths: 4, sides: false,
    steps: ['Hands and feet on the floor.', 'Lift your hips up high, like an upside-down V.', 'Look back at your knees. Woof!'],
    fig: { hip: [166, 176], torso: 140, head: 110, armA: [136, 136], armB: [134, 134], legA: [74, 74], legB: [70, 70] },
  },
  {
    id: 'cobra', name: 'Baby cobra', sanskrit: 'Bhujangasana', breaths: 3, sides: false,
    steps: ['Lie on your tummy, hands under your shoulders.', 'Gently lift your head and chest a little.', 'Hiss like a snake: sss!'],
    fig: { hip: [150, 252], torso: -25, head: -45, armA: [102, 2], armB: [98, -2], legA: [178, 178], legB: [176, 176] },
  },
  {
    id: 'child', name: "Child's pose", sanskrit: 'Balasana', breaths: 5, sides: false,
    steps: ['Kneel and sit back on your heels.', 'Fold forward and rest your forehead on the floor.', 'Stretch your arms forward on the floor. Breathe slowly.'],
    fig: { hip: [192, 230], torso: 166, head: 176, armA: [178, 180], armB: [176, 178], legA: [150, -3], legB: [148, -5] },
  },
  {
    id: 'butterfly', name: 'Butterfly', sanskrit: 'Baddha Konasana', breaths: 5, sides: false,
    outCue: 'Breathe out. Flap your wings.',
    steps: ['Sit down and put the soles of your feet together.', 'Hold your feet.', 'Flap your knees gently like butterfly wings.'],
    fig: { hip: [150, 244], torso: -90, armA: [97, 93], armB: [83, 87], legA: [190, 35], legB: [-10, 145] },
  },
  {
    id: 'frog', name: 'Frog squat', sanskrit: 'Malasana', breaths: 4, sides: false,
    steps: ['Feet apart. Squat down low like a frog.', 'Hands together in front of your chest.', 'Elbows gently push your knees out.'],
    fig: { hip: [150, 235], torso: -90, armA: [115, -60], armB: [65, -120], legA: [200, 75], legB: [-20, 105] },
  },
  {
    id: 'boat', name: 'Boat', sanskrit: 'Navasana', breaths: 3, sides: false,
    steps: ['Sit with your knees bent and feet on the floor.', 'Lean back a little and lift your feet.', 'Arms forward. Row your boat!'],
    fig: { hip: [150, 250], torso: -115, head: -108, armA: [12, 12], armB: [8, 8], legA: [-47, 2], legB: [-43, -2] },
  },
  {
    id: 'lion', name: "Lion's breath", sanskrit: 'Simhasana', breaths: 3, sides: false,
    outCue: 'Breathe out and roar!',
    steps: ['Kneel and sit on your heels, hands on your knees.', 'Breathe in through your nose.', 'Open your mouth wide, stick out your tongue, and roar like a lion!'],
    fig: { hip: [160, 252], torso: -95, head: -85, roar: true, armA: [62, 42], armB: [58, 38], legA: [12, 178], legB: [8, 176] },
  },
  {
    id: 'forwardfold', name: 'Seated forward fold', sanskrit: 'Paschimottanasana', breaths: 4, sides: false,
    steps: ['Sit with your legs straight out in front.', 'Reach up tall.', 'Fold forward gently toward your toes. No pulling.'],
    fig: { hip: [100, 254], torso: -40, head: -34, armA: [30, 30], armB: [26, 26], legA: [-1, -1], legB: [1, 1] },
  },
  {
    id: 'happybaby', name: 'Happy baby', sanskrit: 'Ananda Balasana', breaths: 4, sides: false,
    steps: ['Lie on your back.', 'Bend your knees and hold your legs.', 'Rock gently from side to side. Smile!'],
    fig: { hip: [160, 250], torso: 182, head: 180, armA: [-40, -30], armB: [-30, -20], legA: [-118, -90], legB: [-108, -86] },
  },
  {
    id: 'twist', name: 'Seated twist', sanskrit: 'Ardha Matsyendrasana (easy)', breaths: 3, sides: true,
    steps: ['Sit cross-legged and tall.', 'Put one hand on the other knee and one hand behind you.', 'Turn gently and look behind you.'],
    fig: { hip: [150, 246], torso: -90, head: -100, armA: [100, 120], armB: [70, 30], legA: [165, -5], legB: [15, 185] },
  },
  {
    id: 'plank', name: 'Plank', sanskrit: 'Phalakasana', breaths: 3, sides: false,
    steps: ['Hands under your shoulders.', 'Legs straight back, toes on the floor.', 'Make your body straight and strong like a plank.'],
    fig: { hip: [163, 221], torso: -24, head: -24, armA: [90, 90], armB: [88, 90], legA: [156, 156], legB: [154, 154] },
  },
];

/** Today's pose: a new one every day, going round the whole set. */
export function poseFor(date) {
  const n = dayNumber(date);
  return POSES[((n % POSES.length) + POSES.length) % POSES.length];
}

export function poseById(id) {
  return POSES.find((p) => p.id === id) || POSES[0];
}
