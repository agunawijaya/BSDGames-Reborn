// Builds worm.sb3: BSD worm(6) as a Scratch 3 project. The point of the exhibit is worm.c's
// process(): a step never moves the body. It draws a new head, and rubs out the last tail cell
// unless the worm is still growing; eating the digit n adds n to `growing`, so the next n steps
// keep their tail. However long the worm is, only two squares change per step.
//
//   node worm/make-sb3.mjs        -> worm/worm.sb3 (+ worm.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg, boardSvg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const W = 20, H = 15, CELL = 24;
const LENGTH = 7; // worm.c: #define LENGTH 7

const p = createProject();
p.globals('score', 'growing', 'dx', 'dy', 'nx', 'ny', 'i', 'k', 'crashed', 'busy', 'gx', 'gy', 'gvalue', 'free');
p.lists('worm x', 'worm y'); // item 1 is the tail, the last item is the head
p.broadcasts('step', 'new goody');
const xOf = (b, col) => b.add(-240 + CELL / 2, b.mul(col, CELL));
const yOf = (b, row) => b.sub(180 - CELL / 2, b.mul(row, CELL));

// ---- Worm: it draws itself with the pen, one square at a time ---------------------------------------
const w = p.target();
const headX = () => w.item('worm x', w.len('worm x'));
const headY = () => w.item('worm y', w.len('worm y'));
const gotoCell = (cx, cy) => w.gotoXY(xOf(w, cx), yOf(w, cy));

w.script(w.whenFlag(), [
  w.set('busy', 1), w.set('crashed', 0), w.set('score', 0), w.set('growing', 0), w.set('dx', 1), w.set('dy', 0),
  w.say(''), w.clearPen(), w.clear('worm x'), w.clear('worm y'),
  // the starting worm: LENGTH body cells in the middle row, head on the right
  w.set('i', 0),
  w.repeat(LENGTH, [
    w.addTo('worm x', w.add(3, w.v('i'))), w.addTo('worm y', 7),
    w.costume('body'), gotoCell(w.add(3, w.v('i')), 7), w.stamp(),
    w.change('i', 1),
  ]),
  w.addTo('worm x', w.add(3, LENGTH)), w.addTo('worm y', 7),
  w.costume('head'), gotoCell(headX(), headY()), w.show(), w.front(),
  w.broadcastWait('new goody'),
  w.resetTimer(), w.set('busy', 0),
]);

// worm.c process(): the whole move
w.script(w.whenReceive('step'), [
  w.set('busy', 1), w.resetTimer(),
  w.set('nx', w.add(headX(), w.v('dx'))), w.set('ny', w.add(headY(), w.v('dy'))),
  // 1. the tail: rub it out, unless we are still growing
  w.ifElse(w.eq(w.v('growing'), 0), [
    w.costume('ground'), gotoCell(w.item('worm x', 1), w.item('worm y', 1)), w.stamp(),
    w.deleteAt('worm x', 1), w.deleteAt('worm y', 1),
  ], [w.change('growing', -1)]),
  // 2. the old head becomes a body square
  w.costume('body'), gotoCell(headX(), headY()), w.stamp(),
  // 3. what is on the new square? a digit is food, anything else is a crash
  w.ifElse(w.and(w.eq(w.v('nx'), w.v('gx')), w.eq(w.v('ny'), w.v('gy'))), [
    w.change('growing', w.v('gvalue')),
    w.change('score', w.v('growing')), // worm.c: score += growing (all the growth still to come)
    w.set('free', 0), // the new goody must not land on the new head either
  ], [
    w.if(w.or(w.or(w.lt(w.v('nx'), 0), w.gt(w.v('nx'), W - 1)), w.or(w.lt(w.v('ny'), 0), w.gt(w.v('ny'), H - 1))), [w.set('crashed', 1)]),
    w.set('i', 0),
    w.repeat(w.len('worm x'), [
      w.change('i', 1),
      w.if(w.and(w.eq(w.item('worm x', w.v('i')), w.v('nx')), w.eq(w.item('worm y', w.v('i')), w.v('ny'))), [w.set('crashed', 1)]),
    ]),
  ]),
  // 4. the new head
  w.addTo('worm x', w.v('nx')), w.addTo('worm y', w.v('ny')),
  w.costume('head'), gotoCell(w.v('nx'), w.v('ny')),
  w.if(w.eq(w.v('free'), 0), [w.broadcastWait('new goody')]),
  w.ifElse(w.eq(w.v('crashed'), 1), [w.say('Well, you ran into something and the game is over.')], [w.set('busy', 0)]),
]);

// keys: h j k l (the original's) and the arrows. Turning back into yourself is allowed, and fatal.
const ready = () => w.and(w.eq(w.v('busy'), 0), w.eq(w.v('crashed'), 0));
for (const [key, dx, dy] of [['h', -1, 0], ['l', 1, 0], ['k', 0, -1], ['j', 0, 1], ['left arrow', -1, 0], ['right arrow', 1, 0], ['up arrow', 0, -1], ['down arrow', 0, 1]]) {
  w.script(w.whenKey(key), [w.if(ready(), [w.set('dx', dx), w.set('dy', dy), w.broadcastWait('step')])]);
}
// worm.c alarm(1): with no key for a second, the worm takes a step on its own
w.script(w.whenFlag(), [w.forever([w.if(w.and(ready(), w.gt(w.timer(), 1)), [w.broadcastWait('step')])])]);

// ---- Goody: prize() puts a digit 1..9 on an empty square --------------------------------------------
const g = p.target();
g.script(g.whenFlag(), [g.hide()]);
g.script(g.whenReceive('new goody'), [
  g.set('free', 0),
  g.repeatUntil(g.eq(g.v('free'), 1), [
    g.set('gx', g.rand(0, W - 1)), g.set('gy', g.rand(0, H - 1)), g.set('free', 1),
    g.set('k', 0),
    g.repeat(g.len('worm x'), [
      g.change('k', 1),
      g.if(g.and(g.eq(g.item('worm x', g.v('k')), g.v('gx')), g.eq(g.item('worm y', g.v('k')), g.v('gy'))), [g.set('free', 0)]),
    ]),
  ]),
  g.set('gvalue', g.rand(1, 9)),
  g.costumeNumber(g.v('gvalue')),
  g.gotoXY(xOf(g, g.v('gx')), yOf(g, g.v('gy'))), g.show(),
]);

// ---- pictures (SVG; no raster) ---------------------------------------------------------------------
const cellSvg = (body) => svg(24, 24, body);
const art = {
  ground: cellSvg(`<rect x="0" y="0" width="24" height="24" fill="#141d2e" stroke="#2b3a55" stroke-width="1"/>`),
  body: cellSvg(`<rect x="2" y="2" width="20" height="20" rx="7" fill="#7bd389" stroke="#2f7a3d" stroke-width="1.5"/><path d="M6 12 h12" stroke="#5db36b" stroke-width="1.5"/>`),
  head: cellSvg(`<rect x="1.5" y="1.5" width="21" height="21" rx="10" fill="#9be7a6" stroke="#2f7a3d" stroke-width="1.5"/><circle cx="9" cy="10" r="2.6" fill="#fff"/><circle cx="15" cy="10" r="2.6" fill="#fff"/><circle cx="9.6" cy="10.4" r="1.3" fill="#1b2436"/><circle cx="15.6" cy="10.4" r="1.3" fill="#1b2436"/><path d="M9 16 q3 2.5 6 0" stroke="#2f7a3d" stroke-width="1.4" fill="none"/>`),
  digit: (n) => cellSvg(`<circle cx="12" cy="12" r="10.5" fill="#ffd166" stroke="#a66b00" stroke-width="1.5"/><text x="12" y="16.5" font-family="Helvetica, Arial, sans-serif" font-size="14" font-weight="bold" text-anchor="middle" fill="#3a2400">${n}</text>`),
};
const { bytes } = await p.write(`${HERE}worm.sb3`, {
  stage: { builder: p.target(), costumes: [p.costume('board', boardSvg(W, H, CELL), 240, 180)] },
  sprites: [
    { name: 'Goody', builder: g, costumes: [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => p.costume(String(n), art.digit(n), 12, 12)), visible: false },
    { name: 'Worm', builder: w, costumes: [p.costume('head', art.head, 12, 12), p.costume('body', art.body, 12, 12), p.costume('ground', art.ground, 12, 12)] },
  ],
  monitors: ['score', 'growing'],
  extensions: ['pen'],
  agent: 'BSDGames source museum (worm/make-sb3.mjs)',
});
console.log(`worm.sb3: ${bytes} bytes; blocks: Worm ${Object.keys(w.blocks).length}, Goody ${Object.keys(g.blocks).length}`);
