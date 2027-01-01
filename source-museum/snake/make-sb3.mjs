// Builds snake.sb3: how the snake in BSD snake(6) chases you. chase() finds the one of 8 directions that points most
// nearly at you, then does NOT simply take it: every free direction gets a weight, the best one loot / 10, the one it
// went last time an extra loot / 20, the rest 1, and the snake picks at random by weight. The richer you are, the
// better it hunts. "This algorithm has bugs; otherwise the snake would get too good."
//
//   node snake/make-sb3.mjs        -> snake/snake.sb3 (+ snake.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const MX = [0, 1, 1, 1, 0, -1, -1, -1], MY = [-1, -1, 0, 1, 1, 1, 0, -1], ABSV = [1, 1.4, 1, 1.4, 1, 1.4, 1, 1.4];
export const COLS = 18, ROWS = 14;
const CELL = 20, GX = -230, GY = 150, BODY = 6, PANEL = { x: 178, y: 36 };

const p = createProject();
p.globals('yc', 'yl', 'hc', 'hl', 'mc', 'ml', 'loot', 'oldw', 'best', 'max', 'v1', 'vp', 'dc', 'dl', 'total', 'i', 'nc', 'nl', 'moves', 'hits',
  'caught', 'busy', 'x', 'y', 'text', 'tx', 'ty', 'j', 'k', 'free', 'step c', 'step l');
p.lists('mx', 'my', 'absv', 'wt', 'body c', 'body l');
p.listValues('mx', MX); p.listValues('my', MY); p.listValues('absv', ABSV);
p.broadcasts('chase', 'draw', 'new game', 'new money');

// ---- Stage: your moves ------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('loot', 0), s.broadcastWait('new game'), s.set('busy', 0)]);
// My Block "you move": one step by (step c, step l) if it stays on the board, then the snake's turn
s.script(s.define('you move', false), [
  s.set('busy', 1),
  s.if(s.and(s.and(s.gt(s.add(s.v('yc'), s.v('step c')), -1), s.lt(s.add(s.v('yc'), s.v('step c')), COLS)), s.and(s.gt(s.add(s.v('yl'), s.v('step l')), -1), s.lt(s.add(s.v('yl'), s.v('step l')), ROWS))), [
    s.change('yc', s.v('step c')), s.change('yl', s.v('step l')),
  ]),
  // the money: 25 more loot, and the snake gets keener
  s.if(s.and(s.eq(s.v('yc'), s.v('mc')), s.eq(s.v('yl'), s.v('ml'))), [s.change('loot', 25), s.broadcastWait('new money')]),
  s.broadcastWait('chase'), s.set('busy', 0),
]);
const move = (key, dc, dl) => s.script(s.whenKey(key), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('caught'), 0)), [s.set('step c', dc), s.set('step l', dl), s.call('you move', false)]),
]);
move('up arrow', 0, -1); move('down arrow', 0, 1); move('left arrow', -1, 0); move('right arrow', 1, 0); move('space', 0, 0);
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('new game'), s.set('busy', 0)])]);
s.script(s.whenKey('l'), [s.if(s.eq(s.v('busy'), 0), [s.change('loot', 25), s.broadcastWait('draw')])]);
s.script(s.whenKey('k'), [s.if(s.and(s.eq(s.v('busy'), 0), s.gt(s.v('loot'), 24)), [s.change('loot', -25), s.broadcastWait('draw')])]);

// ---- Snake: chase() ----------------------------------------------------------------------------------------------------
const n = p.target();
n.script(n.whenReceive('new game'), [
  n.set('yc', 3), n.set('yl', 10), n.set('hc', 14), n.set('hl', 3), n.set('oldw', 1), n.set('caught', 0), n.set('moves', 0), n.set('hits', 0),
  n.clear('body c'), n.clear('body l'), n.repeat(BODY, [n.addTo('body c', n.v('hc')), n.addTo('body l', n.v('hl'))]),
  n.clear('wt'), n.repeat(8, [n.addTo('wt', 0)]),
  n.broadcastWait('new money'), n.broadcastWait('draw'),
]);
n.script(n.whenReceive('new money'), [
  n.set('free', 0),
  n.repeatUntil(n.eq(n.v('free'), 1), [
    n.set('mc', n.rand(0, COLS - 1)), n.set('ml', n.rand(0, ROWS - 1)), n.set('free', 1),
    n.if(n.and(n.eq(n.v('mc'), n.v('yc')), n.eq(n.v('ml'), n.v('yl'))), [n.set('free', 0)]),
    n.if(n.and(n.eq(n.v('mc'), n.v('hc')), n.eq(n.v('ml'), n.v('hl'))), [n.set('free', 0)]),
  ]),
]);
n.script(n.whenReceive('chase'), [
  // which direction points most nearly at you? (the cosine of the angle, from a dot product)
  n.set('dc', n.sub(n.v('yc'), n.v('hc'))), n.set('dl', n.sub(n.v('yl'), n.v('hl'))),
  n.set('v1', n.mathop('sqrt', n.add(n.mul(n.v('dc'), n.v('dc')), n.mul(n.v('dl'), n.v('dl'))))),
  n.set('best', 1), n.set('max', 0), n.set('i', 0),
  n.repeat(8, [
    n.change('i', 1),
    n.set('vp', n.add(n.mul(n.v('dc'), n.item('mx', n.v('i'))), n.mul(n.v('dl'), n.item('my', n.v('i'))))),
    n.ifElse(n.gt(n.v('v1'), 0), [n.set('vp', n.div(n.v('vp'), n.mul(n.v('v1'), n.item('absv', n.v('i')))))], [n.set('vp', 1)]),
    n.if(n.gt(n.v('vp'), n.v('max')), [n.set('max', n.v('vp')), n.set('best', n.v('i'))]),
  ]),
  // the weights: loot / 10 for the best way, 1 for the others, loot / 20 more for the way it went last time
  n.set('i', 0), n.set('total', 0),
  n.repeat(8, [
    n.change('i', 1), n.set('nc', n.add(n.v('hc'), n.item('mx', n.v('i')))), n.set('nl', n.add(n.v('hl'), n.item('my', n.v('i')))),
    n.replace('wt', n.v('i'), 0),
    n.if(n.and(n.and(n.and(n.gt(n.v('nc'), -1), n.lt(n.v('nc'), COLS)), n.and(n.gt(n.v('nl'), -1), n.lt(n.v('nl'), ROWS))), n.not(n.and(n.eq(n.v('nc'), n.v('mc')), n.eq(n.v('nl'), n.v('ml'))))), [
      n.ifElse(n.eq(n.v('i'), n.v('best')), [n.replace('wt', n.v('i'), n.mathop('floor', n.div(n.v('loot'), 10)))], [n.replace('wt', n.v('i'), 1)]),
      n.if(n.eq(n.v('i'), n.v('oldw')), [n.replace('wt', n.v('i'), n.add(n.item('wt', n.v('i')), n.mathop('floor', n.div(n.v('loot'), 20))))]),
    ]),
    n.change('total', n.item('wt', n.v('i'))),
  ]),
  // a random number below the total picks a direction, each as likely as its weight
  n.set('vp', n.rand(0, n.sub(n.v('total'), 1))), n.set('i', 1),
  n.repeatUntil(n.lt(n.v('vp'), n.item('wt', n.v('i'))), [n.change('vp', n.sub(0, n.item('wt', n.v('i')))), n.change('i', 1)]),
  n.set('oldw', n.v('i')), n.change('moves', 1), n.if(n.eq(n.v('i'), n.v('best')), [n.change('hits', 1)]),
  n.insertAt('body c', 1, n.v('hc')), n.insertAt('body l', 1, n.v('hl')), n.deleteAt('body c', BODY + 1), n.deleteAt('body l', BODY + 1),
  n.change('hc', n.item('mx', n.v('i'))), n.change('hl', n.item('my', n.v('i'))),
  n.if(n.and(n.eq(n.v('hc'), n.v('yc')), n.eq(n.v('hl'), n.v('yl'))), [n.set('caught', 1)]),
  n.broadcastWait('draw'),
]);

// ---- Board ------------------------------------------------------------------------------------------------------------
const b = p.target({ 'seg': 0, 'ang': 0, 'len': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
const cx = (c) => b.add(GX + CELL / 2, b.mul(c, CELL)), cy = (l) => b.sub(GY - CELL / 2, b.mul(l, CELL));
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(),
  b.costume('coin'), b.gotoXY(cx(b.v('mc')), cy(b.v('ml'))), b.stamp(),
  b.set('seg', BODY + 1),
  b.repeat(BODY, [b.change('seg', -1), b.costume('body'), b.gotoXY(cx(b.item('body c', b.v('seg'))), cy(b.item('body l', b.v('seg')))), b.stamp()]),
  b.costume('head'), b.gotoXY(cx(b.v('hc')), cy(b.v('hl'))), b.stamp(),
  b.ifElse(b.eq(b.v('caught'), 1), [b.costume('caught')], [b.costume('you')]), b.gotoXY(cx(b.v('yc')), cy(b.v('yl'))), b.stamp(),
  // the compass of weights: each bar as long as that direction's weight, the best one gold, last time's outlined
  b.set('seg', 0),
  b.repeat(8, [
    b.change('seg', 1), b.set('ang', b.mul(b.sub(b.v('seg'), 1), 45)), b.set('len', b.add(14, b.mul(4, b.item('wt', b.v('seg'))))),
    b.if(b.gt(b.v('len'), 70), [b.set('len', 70)]),
    b.penSize(9), b.ifElse(b.eq(b.v('seg'), b.v('best')), [b.penColor('#ffd166')], [b.penColor('#7fb7a4')]),
    b.penUp(), b.gotoXY(b.add(PANEL.x, b.mul(10, b.mathop('sin', b.v('ang')))), b.add(PANEL.y, b.mul(10, b.mathop('cos', b.v('ang'))))), b.penDown(),
    b.gotoXY(b.add(PANEL.x, b.mul(b.v('len'), b.mathop('sin', b.v('ang')))), b.add(PANEL.y, b.mul(b.v('len'), b.mathop('cos', b.v('ang'))))), b.penUp(),
    b.set('text', b.item('wt', b.v('seg'))), b.set('tx', b.sub(b.add(PANEL.x, b.mul(b.add(b.v('len'), 9), b.mathop('sin', b.v('ang')))), 3)), b.set('ty', b.add(PANEL.y, b.mul(b.add(b.v('len'), 9), b.mathop('cos', b.v('ang'))))), b.call('stamp text'),
  ]),
  b.set('text', b.join('loot ', b.v('loot'))), b.set('tx', 136), b.set('ty', -60), b.call('stamp text'),
  b.set('text', b.join('best ', b.join(b.v('hits'), b.join(' of ', b.v('moves'))))), b.set('tx', 136), b.set('ty', -80), b.call('stamp text'),
  b.if(b.eq(b.v('caught'), 1), [b.set('text', 'caught!'), b.set('tx', 136), b.set('ty', -104), b.call('stamp text')]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyz0123456789!:'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f1f6ef">${ch}</text>`);
const head = svg(22, 22, `<ellipse cx="11" cy="11" rx="10" ry="9" fill="#4f9a3a" stroke="#24531a" stroke-width="1.5"/><circle cx="7" cy="8" r="2.4" fill="#fff"/><circle cx="15" cy="8" r="2.4" fill="#fff"/><circle cx="7.5" cy="8.5" r="1.2" fill="#111"/><circle cx="15.5" cy="8.5" r="1.2" fill="#111"/><path d="M11 18 l -2 4 M11 18 l 2 4" stroke="#c0392b" stroke-width="1.2"/>`);
const body = svg(20, 20, `<circle cx="10" cy="10" r="8" fill="#6bb24f" stroke="#2f6a22" stroke-width="1.5"/><path d="M5 10 q 5 -5 10 0" stroke="#a7d98f" stroke-width="1.2" fill="none"/>`);
const you = (hit) => svg(20, 22, `<circle cx="10" cy="6" r="4.5" fill="#f2c9a0" stroke="#7a5230"/><path d="M4 21 L6 11 L14 11 L16 21 Z" fill="${hit ? '#c0392b' : '#2f6fb3'}" stroke="#1d3c63"/><rect x="5" y="1" width="10" height="3" rx="1" fill="#8a6238"/>`);
const coin = svg(18, 18, `<circle cx="9" cy="9" r="7.5" fill="#ffd166" stroke="#b8860b" stroke-width="1.5"/><text x="9" y="13" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="10" fill="#8a5a00">$</text>`);
const backdrop = svg(480, 360, `
  <defs><pattern id="grass" width="20" height="20" patternUnits="userSpaceOnUse"><rect width="20" height="20" fill="#3d6b3a"/><rect width="10" height="10" fill="#426f3e"/><rect x="10" y="10" width="10" height="10" fill="#426f3e"/></pattern></defs>
  <rect width="480" height="360" fill="#203526"/>
  <rect x="10" y="30" width="${COLS * CELL}" height="${ROWS * CELL}" fill="url(#grass)" stroke="#8a6238" stroke-width="4"/>
  <rect x="376" y="30" width="96" height="290" rx="8" fill="#15241a" stroke="#4b6b52"/>
  <text x="384" y="46" font-family="Sans Serif" font-size="8" fill="#a8c9b0" letter-spacing="1">THE SNAKE'S</text><text x="384" y="57" font-family="Sans Serif" font-size="8" fill="#a8c9b0" letter-spacing="1">WEIGHTS</text>
  <text x="10" y="340" font-family="Sans Serif" font-size="9" fill="#a8c9b0">arrows: move · space: stay · l / k: more or less loot · n: new game</text>`);
const { bytes } = await p.write(`${HERE}snake.sb3`, {
  stage: { builder: s, costumes: [p.costume('jungle floor', backdrop, 240, 180)] },
  sprites: [
    { name: 'Snake', builder: n, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [p.costume('head', head, 11, 11), p.costume('body', body, 10, 10), p.costume('you', you(false), 10, 11), p.costume('caught', you(true), 10, 11), p.costume('coin', coin, 9, 9), ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (snake/make-sb3.mjs)',
});
console.log(`snake.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Snake ${Object.keys(n.blocks).length}, Board ${Object.keys(b.blocks).length}`);
