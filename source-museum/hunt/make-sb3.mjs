// Builds hunt.sb3: a ricochet lab for BSD hunt's move_normal_shot(). A bullet hitting a mirror turns
// by looking up a four-line table (no angles, no trigonometry), and, the original's surprise, the
// mirror then flips: '/' becomes '\' and '\' becomes '/', so the next bullet takes another path.
//
//   node hunt/make-sb3.mjs        -> hunt/hunt.sb3 (+ hunt.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const W = 18, H = 15, CELL = 24, LEFT = -192; // the board starts 48 px in, leaving room for the gun
const MIRRORS = 22, MAX_STEPS = 300;
const LEFTS = 1, RIGHT = 2, ABOVE = 3, BELOW = 4; // hunt.h's four faces, numbered for Scratch lists

const p = createProject();
p.globals('row', 'bx', 'by', 'dir', 'steps', 'bounces', 'flip', 'busy', 'done', 'cx', 'cy', 'cell', 'delay', 'k', 'shots');
p.lists('maze', 'slash turns', 'backslash turns', 'step x', 'step y', 'path x', 'path y');
p.broadcasts('random maze', 'draw board', 'redraw cell', 'fire', 'aim');
const xOf = (b, col) => b.add(LEFT + CELL / 2, b.mul(col, CELL));
const yOf = (b, row) => b.sub(180 - CELL / 2, b.mul(row, CELL));
const index = (b, col, row) => b.add(b.add(b.mul(row, W), col), 1);

// ---- Stage: the maze, the keys, the mouse -------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('flip', 1), s.set('row', 7), s.set('delay', 0.03), s.set('shots', 0),
  // shots.c: the two tables. Read "a bullet moving LEFT that meets '/' goes DOWN", and so on.
  s.clear('slash turns'), ...[BELOW, ABOVE, RIGHT, LEFTS].map((d) => s.addTo('slash turns', d)),
  s.clear('backslash turns'), ...[ABOVE, BELOW, LEFTS, RIGHT].map((d) => s.addTo('backslash turns', d)),
  s.clear('step x'), ...[-1, 1, 0, 0].map((d) => s.addTo('step x', d)),
  s.clear('step y'), ...[0, 0, -1, 1].map((d) => s.addTo('step y', d)),
  s.broadcastWait('random maze'), s.broadcast('aim'), s.set('busy', 0),
]);
s.script(s.whenReceive('random maze'), [
  s.clear('maze'), s.repeat(W * H, [s.addTo('maze', 0)]),
  s.repeat(MIRRORS, [s.replace('maze', s.rand(1, W * H), s.rand(1, 2))]),
  s.clear('path x'), s.clear('path y'),
  s.broadcastWait('draw board'),
]);
const idle = () => s.eq(s.v('busy'), 0);
s.script(s.whenKey('up arrow'), [s.if(s.and(idle(), s.gt(s.v('row'), 0)), [s.change('row', -1), s.broadcast('aim')])]);
s.script(s.whenKey('down arrow'), [s.if(s.and(idle(), s.lt(s.v('row'), H - 1)), [s.change('row', 1), s.broadcast('aim')])]);
s.script(s.whenKey('space'), [s.if(idle(), [s.broadcast('fire')])]);
s.script(s.whenKey('f'), [s.if(idle(), [s.set('flip', s.sub(1, s.v('flip')))])]);
s.script(s.whenKey('r'), [s.if(idle(), [s.set('busy', 1), s.broadcastWait('random maze'), s.set('busy', 0)])]);
// click a square: empty -> '/' -> '\' -> empty
s.script(s.whenStageClicked(), [
  s.if(idle(), [
    s.set('cx', s.mathop('floor', s.div(s.sub(s.mouseX(), LEFT), CELL))),
    s.set('cy', s.mathop('floor', s.div(s.sub(180, s.mouseY()), CELL))),
    s.if(s.and(s.and(s.gt(s.v('cx'), -1), s.lt(s.v('cx'), W)), s.and(s.gt(s.v('cy'), -1), s.lt(s.v('cy'), H))), [
      s.replace('maze', index(s, s.v('cx'), s.v('cy')), s.mod(s.add(s.item('maze', index(s, s.v('cx'), s.v('cy'))), 1), 3)),
      s.broadcastWait('redraw cell'),
    ]),
  ]),
]);

// ---- Board: stamps the mirrors ------------------------------------------------------------------------
const b = p.target();
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw board'), [
  b.clearPen(), b.set('k', 0),
  b.repeat(W * H, [
    b.change('k', 1),
    b.if(b.gt(b.item('maze', b.v('k')), 0), [
      b.costumeNumber(b.add(b.item('maze', b.v('k')), 1)),
      b.gotoXY(xOf(b, b.mod(b.sub(b.v('k'), 1), W)), yOf(b, b.mathop('floor', b.div(b.sub(b.v('k'), 1), W)))),
      b.stamp(),
    ]),
  ]),
]);
// one square: rub it out, then draw what is there now (costume 1 ground, 2 '/', 3 '\')
b.script(b.whenReceive('redraw cell'), [
  b.gotoXY(xOf(b, b.v('cx')), yOf(b, b.v('cy'))), b.costume('ground'), b.stamp(),
  b.if(b.gt(b.item('maze', index(b, b.v('cx'), b.v('cy'))), 0), [b.costumeNumber(b.add(b.item('maze', index(b, b.v('cx'), b.v('cy'))), 1)), b.stamp()]),
]);

// ---- Gun: sits at the chosen row ------------------------------------------------------------------------
const g = p.target();
g.script(g.whenReceive('aim'), [g.show(), g.gotoXY(LEFT - CELL / 2, yOf(g, g.v('row')))]);

// ---- Bullet: move_normal_shot() ---------------------------------------------------------------------------
const u = p.target();
const here = () => index(u, u.v('bx'), u.v('by'));
u.script(u.whenFlag(), [u.hide()]);
u.script(u.whenReceive('fire'), [
  u.set('busy', 1), u.change('shots', 1),
  u.broadcastWait('draw board'), // wipe the last trail
  u.clear('path x'), u.clear('path y'),
  u.set('bx', -1), u.set('by', u.v('row')), u.set('dir', RIGHT), u.set('steps', 0), u.set('bounces', 0), u.set('done', 0),
  u.gotoXY(xOf(u, -1), yOf(u, u.v('row'))), u.show(), u.front(),
  u.penColor('#ffd166'), u.penSize(3), u.penDown(),
  u.repeatUntil(u.eq(u.v('done'), 1), [
    u.change('bx', u.item('step x', u.v('dir'))), u.change('by', u.item('step y', u.v('dir'))), u.change('steps', 1),
    u.ifElse(u.or(u.or(u.lt(u.v('bx'), 0), u.gt(u.v('bx'), W - 1)), u.or(u.lt(u.v('by'), 0), u.gt(u.v('by'), H - 1))), [
      u.set('done', 1), // a plain wall: the bullet stops here (in hunt it explodes)
    ], [
      u.addTo('path x', u.v('bx')), u.addTo('path y', u.v('by')),
      u.set('cell', u.item('maze', here())),
      u.if(u.eq(u.v('cell'), 1), [ // WALL4, '/'
        u.set('dir', u.item('slash turns', u.v('dir'))), u.change('bounces', 1),
        u.if(u.eq(u.v('flip'), 1), [u.replace('maze', here(), 2)]),
      ]),
      u.if(u.eq(u.v('cell'), 2), [ // WALL5, '\'
        u.set('dir', u.item('backslash turns', u.v('dir'))), u.change('bounces', 1),
        u.if(u.eq(u.v('flip'), 1), [u.replace('maze', here(), 1)]),
      ]),
    ]),
    u.gotoXY(xOf(u, u.v('bx')), yOf(u, u.v('by'))),
    u.if(u.and(u.gt(u.v('cell'), 0), u.eq(u.v('flip'), 1)), [
      u.penUp(), u.set('cx', u.v('bx')), u.set('cy', u.v('by')), u.broadcastWait('redraw cell'), u.penDown(),
    ]),
    u.set('cell', 0),
    u.if(u.gt(u.v('steps'), MAX_STEPS), [u.set('done', 1)]),
    u.wait(u.v('delay')),
  ]),
  u.penUp(),
  u.say(u.join(u.v('bounces'), ' bounces')),
  u.set('busy', 0),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
let grid = '';
for (let c = 0; c <= W; c++) grid += `<line x1="${48 + c * CELL}" y1="0" x2="${48 + c * CELL}" y2="360" stroke="#2b3a55"/>`;
for (let r = 0; r <= H; r++) grid += `<line x1="48" y1="${r * CELL}" x2="480" y2="${r * CELL}" stroke="#2b3a55"/>`;
const backdrop = svg(480, 360, `<rect width="480" height="360" fill="#0f1626"/><rect x="48" width="432" height="360" fill="#141d2e"/>${grid}<rect x="46" y="0" width="3" height="360" fill="#5a6b8c"/>`);
const cellSvg = (body) => svg(24, 24, body);
const art = {
  ground: cellSvg(`<rect x="0" y="0" width="24" height="24" fill="#141d2e" stroke="#2b3a55" stroke-width="1"/>`),
  slash: cellSvg(`<line x1="3" y1="21" x2="21" y2="3" stroke="#9fd8ff" stroke-width="3.5" stroke-linecap="round"/><line x1="5" y1="21" x2="21" y2="5" stroke="#e8f6ff" stroke-width="1"/>`),
  backslash: cellSvg(`<line x1="3" y1="3" x2="21" y2="21" stroke="#9fd8ff" stroke-width="3.5" stroke-linecap="round"/><line x1="3" y1="5" x2="19" y2="21" stroke="#e8f6ff" stroke-width="1"/>`),
  gun: cellSvg(`<rect x="2" y="7" width="12" height="10" rx="2" fill="#8d99ae" stroke="#2d3748"/><rect x="12" y="10" width="11" height="4" fill="#cbd5e0" stroke="#2d3748"/>`),
  bullet: cellSvg(`<circle cx="12" cy="12" r="4.5" fill="#ffd166" stroke="#fff3c4" stroke-width="1.5"/>`),
};
const { bytes } = await p.write(`${HERE}hunt.sb3`, {
  stage: { builder: s, costumes: [p.costume('maze', backdrop, 240, 180)] },
  sprites: [
    { name: 'Board', builder: b, costumes: [p.costume('ground', art.ground, 12, 12), p.costume('slash', art.slash, 12, 12), p.costume('backslash', art.backslash, 12, 12)], visible: false },
    { name: 'Gun', builder: g, costumes: [p.costume('gun', art.gun, 12, 12)] },
    { name: 'Bullet', builder: u, costumes: [p.costume('bullet', art.bullet, 12, 12)], visible: false },
  ],
  monitors: ['bounces', 'flip'],
  extensions: ['pen'],
  agent: 'BSDGames source museum (hunt/make-sb3.mjs)',
});
console.log(`hunt.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Board ${Object.keys(b.blocks).length}, Bullet ${Object.keys(u.blocks).length}`);
