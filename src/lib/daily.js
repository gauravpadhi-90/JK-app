// The day's plan, made by the app itself: every date gets its own exercises,
// Solve challenge, drawing prompt, meditation practice and family activity.
// The same date always gives the same plan on every phone and on the TV.

import { daysBetween, weekday } from './dates.js';

const EPOCH = '2026-12-07';

/** Day number since the plan started (can be negative before it). */
export function dayNumber(date) {
  return daysBetween(EPOCH, date);
}

function pick(list, n) {
  const i = ((n % list.length) + list.length) % list.length;
  return list[i];
}

export const EXERCISES = [
  { name: 'Jumping jacks', how: 'Jump, open arms and legs wide, jump back together. 10 times.' },
  { name: 'Frog jumps', how: 'Squat low like a frog, then jump forward. 8 jumps.' },
  { name: 'Arm circles', how: 'Arms out to the sides, draw small circles, then big ones. 10 each way.' },
  { name: 'Running on the spot', how: 'Run fast without moving forward for 20 seconds.' },
  { name: 'Toe touches', how: 'Stand tall, reach down and touch your toes softly. 10 times.' },
  { name: 'Bear walk', how: 'Hands and feet on the floor, walk like a bear across the room.' },
  { name: 'Side bends', how: 'Hands on hips, bend to one side, then the other. 10 times.' },
  { name: 'Star jumps', how: 'Jump up and spread arms and legs like a star. 8 times.' },
  { name: 'Hopping', how: 'Hop on one foot 5 times, then on the other foot.' },
  { name: 'Knee lifts', how: 'Lift each knee up to touch your hand. 10 times each side.' },
];

export function exercisesFor(date) {
  const n = dayNumber(date);
  return [pick(EXERCISES, n), pick(EXERCISES, n + 3), pick(EXERCISES, n + 7)];
}

export const THINKING_HABITS = [
  { name: 'Try again', ask: 'What else could we try?' },
  { name: 'Say why', ask: 'Why do you think so?' },
  { name: 'Plan first', ask: 'What will you do first?' },
  { name: 'Guess, then test', ask: 'What do you think will happen?' },
  { name: 'Another way', ask: 'Can you do it a different way?' },
  { name: 'Teach it', ask: 'Can you show someone how you did it?' },
];

export function habitFor(date) {
  return pick(THINKING_HABITS, Math.floor(dayNumber(date) / 7));
}

export const SOLVE = [
  { kind: 'Building', task: 'Build the tallest tower you can with cups or blocks. What makes it fall? Try again.', needs: 'cups or blocks' },
  { kind: 'Sink or float', task: 'Put 6 small things by a bowl of water. Guess which will float, then test each one.', needs: 'a bowl of water, a spoon, a leaf, a coin, a cork, a key' },
  { kind: 'Odd one out', task: 'Put out 3 fruits and a spoon. Which is the odd one out, and why? Then make your own for a grown-up.', needs: '3 fruits and a spoon' },
  { kind: 'Clue hunt', task: 'Hide a toy. Give 3 picture clues (draw them). She follows the clues to find it.', needs: 'a toy, paper, a pencil' },
  { kind: 'Moving challenge', task: 'Cross the room without touching the floor, using cushions as stepping stones.', needs: 'cushions' },
  { kind: 'Sorting', task: 'Sort a pile of toys in her own way. Then she tells you her rule, and you guess it.', needs: 'a pile of toys' },
  { kind: 'Pattern', task: 'Make a pattern with spoons and forks: spoon, fork, spoon… What comes next? Make a new pattern.', needs: 'spoons and forks' },
  { kind: 'Building', task: 'Make a bridge between two books that a toy car can cross.', needs: 'two books, paper or card, a toy car' },
  { kind: 'Fix-it', task: 'The ball rolled under the bed. How can we get it out safely? Try her ideas.', needs: 'a ball, a stick or a ruler' },
  { kind: 'Guess, then check', task: 'Which cup holds more water? Guess, then pour from one into the other to check.', needs: 'two different cups, water' },
  { kind: 'How many ways', task: 'How many ways can you carry 3 toys across the room without using your hands?', needs: '3 soft toys' },
  { kind: 'Fair share', task: 'Share 12 grapes (or biscuits) fairly between 3 plates. How did you do it?', needs: '12 grapes, 3 plates' },
  { kind: 'Building', task: 'Build a house for a small toy with pillows and a blanket. Does it have a door?', needs: 'pillows, a blanket, a small toy' },
  { kind: 'Shadows', task: 'Make shadows on the wall with a torch. Which shape makes the biggest shadow?', needs: 'a torch' },
  { kind: 'Estimate', task: 'How many steps from the door to the bed? Guess first, then count.', needs: 'nothing' },
  { kind: 'Copy me', task: 'Make a small pattern with 5 blocks. She copies it exactly, then makes one for you.', needs: '10 blocks or buttons' },
  { kind: 'Heavier or lighter', task: 'Which is heavier: a shoe or a book? Guess, then hold one in each hand.', needs: 'a shoe, a book, an apple' },
  { kind: 'Moving challenge', task: 'Make an obstacle course (under the table, over a cushion) and find the quickest way through.', needs: 'chairs, cushions' },
  { kind: 'Paper', task: 'Fold a paper boat. Does it float? How can you make it float longer?', needs: 'paper, a bowl of water' },
  { kind: 'Story problem', task: "Teddy is hungry but can't reach the shelf. How can we help him? Act out her ideas.", needs: 'a teddy' },
  { kind: 'Shapes hunt', task: 'Find 5 circles and 5 squares in the house. Which was hardest to find?', needs: 'nothing' },
  { kind: 'Ramp', task: 'Make a ramp with a board and books. How high should it be for the ball to roll the farthest?', needs: 'a board or tray, books, a ball' },
  { kind: 'Odd one out', task: 'Put out 4 things of the same colour and 1 different. Which is the odd one out? Then swap roles.', needs: '5 small things' },
  { kind: 'Sound hunt', task: 'Close your eyes and listen. Guess what makes each sound (a spoon tap, paper, water).', needs: 'a spoon, paper, a glass of water' },
  { kind: 'Fix-it', task: 'The tower keeps falling. How can we make it stronger? Try 3 ideas.', needs: 'blocks or cups' },
  { kind: 'Spot the difference', task: 'Draw two simple pictures with 3 differences. She finds them, then makes one for you.', needs: 'paper, a pencil' },
  { kind: 'Puzzle', task: 'Do a jigsaw or a maze together. Let her lead; ask before you help.', needs: 'a jigsaw or a maze' },
  { kind: 'What would happen if', task: 'What happens if we mix water with salt? With oil? Guess, then test in two glasses.', needs: '2 glasses, water, salt, oil, a spoon' },
];

export function solveFor(date) {
  return pick(SOLVE, dayNumber(date));
}

export const DRAWING = [
  'Your favourite animal in its home',
  'What you can see from the window',
  'Your family eating dinner together',
  'A story: a cat who wants to fly',
  'From memory: your school bag',
  'A garden with five flowers of different colours',
  'Yourself as a superhero',
  'The sky at night',
  'A bowl of fruit you can see on the table',
  'A rainy day',
  'Your dream house',
  'An elephant at a birthday party',
  'A fish under the sea',
  'From memory: your favourite toy',
  'A train with four carriages',
  'One tree in summer, rain and winter',
  'Your best friend',
  'A busy market',
  'A butterfly with matching wings',
  'A story: a lost puppy finds its way home',
  'Kites in the sky',
  'A birthday cake for Kayra',
  'What makes you happy',
  'Diwali lamps',
  'A jungle with three animals hiding',
  'Your street',
  'A robot that helps at home',
  'A rocket going to the moon',
  'A picnic in the park',
  'Anything, using only circles',
];

export function drawingFor(date) {
  return pick(DRAWING, dayNumber(date));
}

export const MEDITATIONS = [
  { name: 'Belly breathing', how: 'Lie down with a soft toy on the tummy. Breathe in and watch the toy go up, breathe out and watch it go down. 10 breaths.' },
  { name: 'Listen to the bell', how: 'Tap a steel glass with a spoon. Eyes closed, lift a hand when the sound has gone. Three times.' },
  { name: 'Five finger breaths', how: 'Trace up each finger while breathing in, down while breathing out. Both hands.' },
  { name: 'Om three times', how: 'Sit tall, breathe in, and say a long Om. Three times, then sit quietly for 10 seconds.' },
  { name: 'Still as a statue', how: 'Sit like a statue for one minute. Notice the sounds around you, then tell one.' },
  { name: 'Flower and candle', how: 'Smell a flower (breathe in slowly), blow out a candle (breathe out slowly). 8 times.' },
];

export function meditationFor(date) {
  return pick(MEDITATIONS, dayNumber(date));
}

export const FAMILY_ACTIVITIES = [
  'A nature walk: each person finds three different leaves',
  'Cook a simple snack together; each girl has her own job',
  'Build a big blanket fort and read a story inside',
  'Family drawing: everyone adds to one big picture',
  'Plant seeds in pots and give each one a name',
  'A treasure hunt at home with picture clues',
  'A dance party: each person chooses one song',
  'A story chain: each person adds one sentence',
  'Tidy and decorate one corner of the house together',
  'A visit to the park or to the grandparents',
];

export function familyActivityFor(date) {
  return pick(FAMILY_ACTIVITIES, Math.floor(dayNumber(date) / 7));
}

export function isSunday(date) {
  return weekday(date) === 0;
}
