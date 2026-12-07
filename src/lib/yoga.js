// Yoga pose of the day: 23 gentle poses that are safe for young children (no
// headstands, shoulder stands, deep back bends or forced stretching). Each pose
// is taught in 2 to 4 steps; every step has a picture of the girl (a frame for
// kidFigure.js) and one short spoken line. The last step is the pose she holds.

import { dayNumber } from './daily.js';

const F = (o) => ({ view: 'front', torso: -90, ...o });
const S = (o) => ({ view: 'side', torso: -90, ...o });

// Starting positions used by many poses.
const STAND_F = F({ hip: [150, 169], armA: [104, 97], armB: [76, 83], legA: [92, 90], legB: [88, 90] });
const STAND_S = S({ hip: [150, 169], armA: [96, 94], armB: [84, 86], legA: [92, 90], legB: [88, 90] });
const WIDE_F = F({ hip: [150, 178], armA: [104, 97], armB: [76, 83], legA: [116, 116], legB: [64, 64] });
// Hands and knees, facing left.
const TABLE_L = S({ dir: -1, hip: [185, 211], torso: 196, head: 200, look: 30, armA: [92, 92], armB: [90, 90], legA: [92, -2], legB: [90, 0] });
// Hands and knees, facing right.
const TABLE_R = S({ hip: [115, 211], torso: -16, head: -20, look: -30, armA: [88, 88], armB: [90, 90], legA: [88, 182], legB: [90, 180] });
// Sitting cross-legged (front).
const CROSS_F = F({ hip: [150, 244], armA: [115, 100], armB: [65, 80], legA: [175, 12], legB: [5, 168] });
// Sitting on the heels, facing right.
const HEELS_R = S({ hip: [150, 237], armA: [96, 94], armB: [84, 86], legA: [22, 178], legB: [24, 180] });

export const POSES = [
  {
    id: 'mountain', name: 'Mountain', sanskrit: 'Tadasana', breaths: 5, sides: false,
    steps: [
      { say: 'Stand tall with your feet together.', f: STAND_F },
      { say: 'Press your palms together at your chest.', f: F({ ...STAND_F, armA: [120, -35], armB: [60, -145] }) },
      { say: 'Reach your arms up high, like a mountain top.', f: F({ ...STAND_F, armA: [-104, -66], armB: [-76, -114] }) },
    ],
  },
  {
    id: 'tree', name: 'Tree', sanskrit: 'Vrikshasana', breaths: 4, sides: true,
    steps: [
      { say: 'Stand tall with your feet together.', f: STAND_F },
      { say: 'Lift one foot. Rest it on your other leg, below the knee.', f: F({ hip: [150, 169], armA: [118, 104], armB: [62, 76], legA: [130, 35], legB: [90, 90] }) },
      { say: 'Press your palms together at your chest.', f: F({ hip: [150, 169], armA: [120, -35], armB: [60, -145], legA: [130, 35], legB: [90, 90] }) },
      { say: 'Grow your branches: stretch your arms up high.', f: F({ hip: [150, 169], armA: [-122, -112], armB: [-58, -68], legA: [130, 35], legB: [90, 90] }) },
    ],
  },
  {
    id: 'star', name: 'Star', sanskrit: 'Utthita Tadasana', breaths: 4, sides: false,
    steps: [
      { say: 'Stand with your feet together.', f: STAND_F },
      { say: 'Jump your feet wide apart.', f: WIDE_F },
      { say: 'Stretch your arms out wide and high. Shine like a star!', f: F({ ...WIDE_F, armA: [-150, -150], armB: [-30, -30] }) },
    ],
  },
  {
    id: 'chair', name: 'Chair', sanskrit: 'Utkatasana', breaths: 4, sides: false,
    steps: [
      { say: 'Stand tall with your feet together.', f: STAND_S },
      { say: 'Reach your arms up high.', f: S({ ...STAND_S, armA: [-88, -88], armB: [-92, -92] }) },
      { say: 'Bend your knees and sit back, as if on a chair.', f: S({ hip: [131, 196], torso: -60, head: -62, armA: [-62, -64], armB: [-66, -68], legA: [27, 104], legB: [25, 105] }) },
    ],
  },
  {
    id: 'warrior1', name: 'Warrior 1', sanskrit: 'Virabhadrasana I', breaths: 4, sides: true,
    steps: [
      { say: 'Stand tall.', f: STAND_S },
      { say: 'Step one foot far back.', f: S({ hip: [150, 184], armA: [96, 94], armB: [84, 86], legA: [128, 128], legB: [45, 90] }) },
      { say: 'Bend your front knee over your ankle.', f: S({ hip: [150, 194], armA: [96, 94], armB: [84, 86], legA: [135, 135], legB: [25, 90] }) },
      { say: 'Reach both arms up high. Strong like a warrior!', f: S({ hip: [150, 194], armA: [-84, -84], armB: [-91, -91], legA: [135, 135], legB: [25, 90] }) },
    ],
  },
  {
    id: 'warrior2', name: 'Warrior 2', sanskrit: 'Virabhadrasana II', breaths: 4, sides: true,
    steps: [
      { say: 'Stand tall.', f: STAND_F },
      { say: 'Step your feet wide apart.', f: F({ hip: [150, 179], armA: [104, 97], armB: [76, 83], legA: [118, 118], legB: [62, 62] }) },
      { say: 'Stretch your arms out straight to the sides.', f: F({ hip: [150, 179], armA: [180, 180], armB: [0, 0], legA: [118, 118], legB: [62, 62] }) },
      { say: 'Bend your front knee and look over your front hand.', f: F({ hip: [150, 190], headView: 'side', armA: [180, 180], armB: [0, 0], legA: [131, 131], legB: [30, 90] }) },
    ],
  },
  {
    id: 'triangle', name: 'Triangle', sanskrit: 'Trikonasana', breaths: 4, sides: true,
    steps: [
      { say: 'Feet wide apart, arms out to the sides.', f: F({ ...WIDE_F, armA: [180, 180], armB: [0, 0] }) },
      { say: 'Reach far to the side with one arm.', f: F({ ...WIDE_F, torso: -60, head: -64, armA: [210, 210], armB: [30, 30] }) },
      { say: 'Hand down to your leg. Other arm up to the sky.', f: F({ ...WIDE_F, torso: -20, head: -24, armA: [-76, -76], armB: [105, 105] }) },
    ],
  },
  {
    id: 'airplane', name: 'Airplane', sanskrit: 'Virabhadrasana III', breaths: 3, sides: true,
    steps: [
      { say: 'Stand tall.', f: STAND_S },
      { say: 'Stretch your arms back, like wings.', f: S({ ...STAND_S, armA: [145, 145], armB: [138, 138] }) },
      { say: 'Lean forward and lift one leg behind you. Fly!', f: S({ hip: [145, 169], torso: -8, head: -10, armA: [-158, -158], armB: [-152, -152], legA: [180, 180], legB: [90, 90] }) },
    ],
  },
  {
    id: 'flamingo', name: 'Flamingo', sanskrit: 'Vrksasana variation', breaths: 4, sides: true,
    steps: [
      { say: 'Stand tall.', f: STAND_S },
      { say: 'Stretch your arms out in front of you.', f: S({ ...STAND_S, armA: [-4, -2], armB: [2, 4] }) },
      { say: 'Lift one knee up high. Balance!', f: S({ hip: [146, 169], armA: [-4, -2], armB: [2, 4], legA: [90, 90], legB: [-4, 92] }) },
    ],
  },
  {
    id: 'moon', name: 'Moon stretch', sanskrit: 'Ardha Chandrasana (standing)', breaths: 3, sides: true,
    steps: [
      { say: 'Stand tall with your feet together.', f: STAND_F },
      { say: 'Arms up high, palms together.', f: F({ ...STAND_F, armA: [-104, -66], armB: [-76, -114] }) },
      { say: 'Bend gently to one side, like a moon.', f: F({ ...STAND_F, hip: [144, 169], torso: -72, head: -66, armA: [-86, -48], armB: [-58, -96] }) },
    ],
  },
  {
    id: 'ragdoll', name: 'Rag doll', sanskrit: 'Uttanasana (soft knees)', breaths: 4, sides: false,
    steps: [
      { say: 'Stand tall.', f: STAND_S },
      { say: 'Bend your knees a little.', f: S({ hip: [146, 171], armA: [96, 94], armB: [84, 86], legA: [82, 98], legB: [80, 100] }) },
      { say: 'Fold forward. Let your head and arms hang down, all floppy.', f: S({ hip: [139, 176], torso: 50, head: 55, armA: [88, 12], armB: [84, 10], legA: [62, 103], legB: [60, 105] }) },
    ],
  },
  {
    id: 'catcow', name: 'Cat and cow', sanskrit: 'Marjaryasana and Bitilasana', breaths: 5, sides: false,
    inCue: 'Breathe in. Cow, look up!', outCue: 'Breathe out. Cat, round your back!',
    steps: [
      { say: 'Come onto your hands and knees. Flat back, like a table.', f: TABLE_L },
      { say: 'Breathe in: tummy down, look up. Moo, like a cow!', f: S({ ...TABLE_L, curve: -10, head: 205, look: 100 }) },
      { say: 'Breathe out: round your back, like a cat. Meow!', f: S({ ...TABLE_L, curve: 18, head: 150, look: -20 }) },
    ],
    hold: 'catcow',
  },
  {
    id: 'downdog', name: 'Downward dog', sanskrit: 'Adho Mukha Svanasana', breaths: 4, sides: false,
    steps: [
      { say: 'Start on your hands and knees.', f: TABLE_L },
      { say: 'Walk your hands forward a little.', f: S({ ...TABLE_L, armA: [117, 117], armB: [115, 115] }) },
      { say: 'Lift your knees and push your hips up high. Woof!', f: S({ dir: -1, hip: [165, 177], torso: 138.6, head: 120, look: -30, armA: [140, 140], armB: [138.6, 138.6], legA: [67, 67], legB: [65, 65] }) },
    ],
  },
  {
    id: 'cobra', name: 'Baby cobra', sanskrit: 'Bhujangasana', breaths: 3, sides: false,
    steps: [
      { say: 'Lie down on your tummy.', f: S({ hip: [120, 249], torso: 0, head: -13, look: 40, armA: [178, 180], armB: [180, 180], legA: [178, 180], legB: [180, 180] }) },
      { say: 'Put your hands under your shoulders.', f: S({ hip: [120, 249], torso: 0, head: -13, look: 40, armA: [-137, 62], armB: [-135, 60], legA: [178, 180], legB: [180, 180] }) },
      { say: 'Gently lift your head and chest a little. Hiss like a snake!', f: S({ hip: [120, 249], torso: -22, head: -35, look: 45, armA: [148, 28], armB: [150, 27], legA: [178, 180], legB: [180, 180] }) },
    ],
  },
  {
    id: 'child', name: "Child's pose", sanskrit: 'Balasana', breaths: 5, sides: false,
    steps: [
      { say: 'Kneel on the floor.', f: S({ dir: -1, hip: [150, 211], armA: [94, 92], armB: [90, 90], legA: [92, -2], legB: [90, 0] }) },
      { say: 'Sit back on your heels.', f: S({ dir: -1, hip: [150, 237], armA: [107, 127], armB: [105, 125], legA: [157, -2], legB: [156, 0] }) },
      { say: 'Fold forward and rest your forehead on the floor.', f: S({ dir: -1, face: 'calm', hip: [150, 237], torso: 170, head: 195, look: -15, armA: [-4, -6], armB: [-5, -5], legA: [157, -2], legB: [156, 0] }) },
      { say: 'Stretch your arms forward on the floor. Breathe slowly.', f: S({ dir: -1, face: 'calm', hip: [150, 237], torso: 170, head: 195, look: -15, armA: [183, 180], armB: [181, 179], legA: [157, -2], legB: [156, 0] }) },
    ],
  },
  {
    id: 'butterfly', name: 'Butterfly', sanskrit: 'Baddha Konasana', breaths: 5, sides: false,
    outCue: 'Breathe out. Flap your wings.',
    steps: [
      { say: 'Sit down tall.', f: CROSS_F },
      { say: 'Put the soles of your feet together.', f: F({ ...CROSS_F, legA: [196, 16], legB: [-16, 164] }) },
      { say: 'Hold your feet. Sit up tall.', f: F({ ...CROSS_F, armA: [88, 92], armB: [92, 88], legA: [196, 16], legB: [-16, 164] }) },
    ],
    hold: 'butterfly',
  },
  {
    id: 'frog', name: 'Frog squat', sanskrit: 'Malasana', breaths: 4, sides: false,
    steps: [
      { say: 'Stand with your feet apart.', f: F({ hip: [150, 170], armA: [104, 97], armB: [76, 83], legA: [98, 98], legB: [82, 82] }) },
      { say: 'Bend your knees and squat down low, like a frog.', f: F({ hip: [150, 228], armA: [95, 92], armB: [85, 88], legA: [200, 75], legB: [-20, 105] }) },
      { say: 'Palms together. Elbows gently push your knees out.', f: F({ hip: [150, 228], armA: [125, -30], armB: [55, -150], legA: [200, 75], legB: [-20, 105] }) },
    ],
  },
  {
    id: 'boat', name: 'Boat', sanskrit: 'Navasana', breaths: 3, sides: false,
    steps: [
      { say: 'Sit with your knees bent and feet on the floor.', f: S({ hip: [130, 248], armA: [47, 72], armB: [45, 70], legA: [-43, 72], legB: [-45, 70] }) },
      { say: 'Hold behind your knees and lean back a little.', f: S({ hip: [130, 248], torso: -110, head: -100, armA: [35, 35], armB: [33, 33], legA: [-43, 72], legB: [-45, 70] }) },
      { say: 'Lift your feet off the floor.', f: S({ hip: [130, 248], torso: -110, head: -100, armA: [35, 35], armB: [33, 33], legA: [-43, 2], legB: [-45, 0] }) },
      { say: 'Let go and reach your arms forward. Row your boat!', f: S({ hip: [130, 248], torso: -110, head: -100, armA: [12, 12], armB: [10, 10], legA: [-43, 2], legB: [-45, 0] }) },
    ],
  },
  {
    id: 'lion', name: "Lion's breath", sanskrit: 'Simhasana', breaths: 3, sides: false,
    outCue: 'Breathe out and roar!',
    steps: [
      { say: 'Kneel and sit back on your heels.', f: HEELS_R },
      { say: 'Put your hands on your knees.', f: S({ ...HEELS_R, torso: -80, head: -84, armA: [81, 81], armB: [79, 79] }) },
      { say: 'Breathe in. Then open your mouth wide, stick out your tongue and roar!', f: S({ ...HEELS_R, face: 'roar', torso: -70, head: -70, look: 15, armA: [74, 74], armB: [72, 72] }) },
    ],
    hold: 'lion',
  },
  {
    id: 'forwardfold', name: 'Seated forward fold', sanskrit: 'Paschimottanasana', breaths: 4, sides: false,
    steps: [
      { say: 'Sit with your legs straight out in front.', f: S({ hip: [105, 248], armA: [96, 92], armB: [94, 90], legA: [3, -1], legB: [4, 0] }) },
      { say: 'Reach your arms up tall.', f: S({ hip: [105, 248], armA: [-88, -88], armB: [-91, -91], legA: [3, -1], legB: [4, 0] }) },
      { say: 'Fold forward gently toward your toes. No pulling.', f: S({ hip: [105, 248], torso: -35, head: -30, look: -10, armA: [32, 44], armB: [30, 45], legA: [3, -1], legB: [4, 0] }) },
    ],
  },
  {
    id: 'happybaby', name: 'Happy baby', sanskrit: 'Ananda Balasana', breaths: 4, sides: false,
    steps: [
      { say: 'Lie down on your back.', f: S({ hip: [178, 249], torso: 182, head: 186, armA: [-2, 0], armB: [-1, 1], legA: [-1, 0], legB: [0, 0] }) },
      { say: 'Bend your knees up to your tummy.', f: S({ hip: [178, 249], torso: 182, head: 186, armA: [-2, 0], armB: [-1, 1], legA: [-118, -32], legB: [-120, -30] }) },
      { say: 'Hold your legs and lift your feet up to the sky. Rock gently and smile!', f: S({ hip: [178, 249], torso: 182, head: 186, armA: [-60, -60], armB: [-58, -58], legA: [-123, -92], legB: [-125, -90] }) },
    ],
  },
  {
    id: 'twist', name: 'Seated twist', sanskrit: 'Ardha Matsyendrasana (easy)', breaths: 3, sides: true,
    steps: [
      { say: 'Sit cross-legged and tall.', f: CROSS_F },
      { say: 'Put one hand on your other knee.', f: F({ ...CROSS_F, torso: -100, armB: [123, 123] }) },
      { say: 'Put your other hand behind you. Turn and look back.', f: F({ ...CROSS_F, torso: -100, headView: 'side', dir: -1, armA: [128, 102], armB: [123, 123], behind: ['armA'] }) },
    ],
  },
  {
    id: 'plank', name: 'Plank', sanskrit: 'Phalakasana', breaths: 3, sides: false,
    steps: [
      { say: 'Start on your hands and knees.', f: TABLE_R },
      { say: 'Step one leg back, toes on the floor.', f: S({ ...TABLE_R, legB: [149, 149] }) },
      { say: 'Step the other leg back. Make your body straight and strong!', f: S({ hip: [118, 219], torso: -24.6, head: -25, look: -20, armA: [88, 88], armB: [90, 90], legA: [154, 154], legB: [155.4, 155.4] }) },
    ],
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

/** The position she holds (the last step). */
export function holdFrame(pose) {
  return pose.steps[pose.steps.length - 1].f;
}

/**
 * For poses that move with the breath: the frame for breathing in and for
 * breathing out. Others keep still.
 */
export function breathFrames(pose) {
  const last = holdFrame(pose);
  if (pose.hold === 'catcow') return { in: pose.steps[1].f, out: pose.steps[2].f };
  if (pose.hold === 'butterfly') return { in: { ...last, legA: [205, 22], legB: [-25, 158] }, out: { ...last, legA: [186, 12], legB: [-6, 168] } };
  if (pose.hold === 'lion') return { in: pose.steps[1].f, out: last };
  return null;
}
