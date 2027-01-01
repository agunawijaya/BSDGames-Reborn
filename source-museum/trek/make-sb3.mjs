// Builds trek.sb3: the phaser hit from BSD trek (phaser.c). A phaser bank fires some units along a course with a
// spread. Each Klingon, nearest first, takes
//     zap = OMEGA * (spread + ALPHA) * (rho + BETA) / (dist^2 + EPSILON) * angle factor * units
// and the units it takes are gone from the bank. rho is a random number from 0 to 1. The comment above that code
// says the angle factor is cos(delta * spread) + GAMMA, but the code computes cos(delta * spread + GAMMA): it can go
// negative (a miss) and never reaches 1. Press c to switch between the two.
//
//   node trek/make-sb3.mjs        -> trek/trek.sb3 (+ trek.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const ALPHA = 3.0, BETA = 3.0, GAMMA = 0.30, EPSILON = 150.0, OMEGA = 10.596, NK = 3, N = 10;
export const SHIP = [5, 4];                  // sector x (row, down) and y (column, across), as in trek
const GX = -206, GY = 140, CW = 28;          // sector (x row, y column) drawn at (GX + y * CW, GY - x * CW)

const p = createProject();
p.globals('busy', 'course', 'units', 'spread', 'rho', 'mode', 'left', 'k', 'dx', 'dy', 'bearing', 'angle factor', 'dist factor', 'hit', 'sx', 'sy',
  'swap', 'x', 'y', 'text', 'tx', 'ty', 'j', 'wedge');
p.lists('kx', 'ky', 'kdist', 'kzap');
p.listValues('kx', [2, 7, 1]);
p.listValues('ky', [6, 1, 1]);
p.listValues('kdist', [0, 0, 0]);
p.listValues('kzap', [0, 0, 0]);
p.broadcasts('fire', 'draw');

// ---- Stage: keys ---------------------------------------------------------------------------------------------------
const s = p.target();
const redo = () => [s.broadcastWait('fire'), s.broadcastWait('draw')];
s.script(s.whenFlag(), [s.set('busy', 1), s.set('course', 45), s.set('units', 400), s.set('spread', 0.4), s.set('rho', 0.5), s.set('mode', 0), ...redo(), s.set('busy', 0)]);
s.script(s.whenKey('right arrow'), [s.set('course', s.mod(s.add(s.v('course'), 5), 360)), ...redo()]);
s.script(s.whenKey('left arrow'), [s.set('course', s.mod(s.add(s.v('course'), 355), 360)), ...redo()]);
s.script(s.whenKey('up arrow'), [s.if(s.lt(s.v('units'), 1000), [s.change('units', 50)]), ...redo()]);
s.script(s.whenKey('down arrow'), [s.if(s.gt(s.v('units'), 50), [s.change('units', -50)]), ...redo()]);
s.script(s.whenKey('s'), [s.set('spread', s.div(s.round(s.mul(s.mod(s.add(s.v('spread'), 0.2), 1.2), 10)), 10)), ...redo()]);
s.script(s.whenKey('c'), [s.set('mode', s.sub(1, s.v('mode'))), ...redo()]);
s.script(s.whenKey('space'), [s.set('rho', s.div(s.rand(0, 32767), 32767)), ...redo()]);     // franf()
s.script(s.whenKey('n'), [
  s.set('k', 0),
  s.repeat(NK, [
    s.change('k', 1),
    s.repeatUntil(s.not(s.and(s.eq(s.item('kx', s.v('k')), SHIP[0]), s.eq(s.item('ky', s.v('k')), SHIP[1]))), [
      s.replace('kx', s.v('k'), s.rand(0, N - 1)), s.replace('ky', s.v('k'), s.rand(0, N - 1)),
    ]),
  ]),
  ...redo(),
]);

// ---- Phasers: compkldist(), sortkl() and the hit formula ----------------------------------------------------------
const c = p.target();
c.script(c.whenReceive('fire'), [
  // compkldist(): the distance to every Klingon
  c.set('k', 0),
  c.repeat(NK, [
    c.change('k', 1),
    c.set('dx', c.sub(SHIP[0], c.item('kx', c.v('k')))), c.set('dy', c.sub(SHIP[1], c.item('ky', c.v('k')))),
    c.replace('kdist', c.v('k'), c.mathop('sqrt', c.add(c.mul(c.v('dx'), c.v('dx')), c.mul(c.v('dy'), c.v('dy'))))),
  ]),
  // sortkl(): nearest first (a bubble sort, as in the C)
  c.set('swap', 1),
  c.repeatUntil(c.eq(c.v('swap'), 0), [
    c.set('swap', 0), c.set('k', 1),
    c.repeat(NK - 1, [
      c.if(c.gt(c.item('kdist', c.v('k')), c.item('kdist', c.add(c.v('k'), 1))), [
        c.set('swap', c.item('kdist', c.v('k'))), c.replace('kdist', c.v('k'), c.item('kdist', c.add(c.v('k'), 1))), c.replace('kdist', c.add(c.v('k'), 1), c.v('swap')),
        c.set('swap', c.item('kx', c.v('k'))), c.replace('kx', c.v('k'), c.item('kx', c.add(c.v('k'), 1))), c.replace('kx', c.add(c.v('k'), 1), c.v('swap')),
        c.set('swap', c.item('ky', c.v('k'))), c.replace('ky', c.v('k'), c.item('ky', c.add(c.v('k'), 1))), c.replace('ky', c.add(c.v('k'), 1), c.v('swap')),
        c.set('swap', 1),
      ]),
      c.change('k', 1),
    ]),
  ]),
  // fire: each Klingon in turn takes its hit out of the bank
  c.set('left', c.v('units')), c.set('k', 0),
  c.repeat(NK, [
    c.change('k', 1), c.replace('kzap', c.v('k'), '-'),
    c.if(c.gt(c.v('left'), 0), [
      c.set('dist factor', c.div(c.mul(c.mul(c.mul(c.add(BETA, c.v('rho')), c.add(ALPHA, c.v('spread'))), OMEGA), c.v('left')),
        c.add(c.mul(c.item('kdist', c.v('k')), c.item('kdist', c.v('k'))), EPSILON))),
      // atan2(dy, dx) with dx = Ship.sectx - k->x, dy = k->y - Ship.secty: 0 is up, 90 is right, in degrees
      c.set('dx', c.sub(SHIP[0], c.item('kx', c.v('k')))), c.set('dy', c.sub(c.item('ky', c.v('k')), SHIP[1])),
      c.ifElse(c.eq(c.v('dx'), 0), [c.ifElse(c.lt(c.v('dy'), 0), [c.set('bearing', -90)], [c.set('bearing', 90)])], [
        c.set('bearing', c.mathop('atan', c.div(c.v('dy'), c.v('dx')))),
        c.if(c.lt(c.v('dx'), 0), [c.ifElse(c.lt(c.v('dy'), 0), [c.change('bearing', -180)], [c.change('bearing', 180)])]),
      ]),
      // anglefactor = cos((atan2(dy, dx) - angle) * spread + GAMMA), in radians; Scratch's cos works in degrees
      c.set('angle factor', c.mul(c.mul(c.sub(c.v('bearing'), c.v('course')), 0.0174532925), c.v('spread'))),
      c.ifElse(c.eq(c.v('mode'), 0), [
        c.set('angle factor', c.mathop('cos', c.mul(c.add(c.v('angle factor'), GAMMA), 57.29577951))),
      ], [
        c.set('angle factor', c.add(c.mathop('cos', c.mul(c.v('angle factor'), 57.29577951)), GAMMA)),   // what the comment says
      ]),
      c.ifElse(c.lt(c.v('angle factor'), 0), [c.replace('kzap', c.v('k'), 'miss')], [
        c.set('hit', c.mathop('floor', c.add(c.mul(c.v('angle factor'), c.v('dist factor')), 0.5))),
        c.replace('kzap', c.v('k'), c.v('hit')), c.change('left', c.sub(0, c.v('hit'))),
      ]),
    ]),
  ]),
]);

// ---- Scope: the quadrant ---------------------------------------------------------------------------------------------
const b = p.target({ 'q': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
const beam = (dirBlock, colour, size) => [b.gotoXY(b.v('sx'), b.v('sy')), b.penColor(colour), b.penSize(size), b.penDown(),
  b.gotoXY(b.add(b.v('sx'), b.mul(150, b.mathop('sin', dirBlock()))), b.add(b.v('sy'), b.mul(150, b.mathop('cos', dirBlock())))), b.penUp()];
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(),
  b.set('sx', GX + SHIP[1] * CW), b.set('sy', GY - SHIP[0] * CW),
  // the beam, and the edges where the angle factor falls to 0
  ...beam(() => b.v('course'), '#ff5a4a', 3),
  // as coded, cos(d * spread + 0.3) >= 0 for d from -(90 + 17.2) / spread to (90 - 17.2) / spread: a lopsided cone.
  // As commented, cos(d * spread) + 0.3 >= 0 for |d| up to 107.5 / spread.
  b.if(b.gt(b.v('spread'), 0), [
    b.ifElse(b.eq(b.v('mode'), 0), [b.set('wedge', b.div(90 - GAMMA * 57.29577951, b.v('spread')))], [b.set('wedge', b.div(Math.acos(-GAMMA) * 57.29577951, b.v('spread')))]),
    b.if(b.lt(b.v('wedge'), 180), [...beam(() => b.add(b.v('course'), b.v('wedge')), '#8a3b33', 1)]),
    b.if(b.eq(b.v('mode'), 0), [b.set('wedge', b.div(90 + GAMMA * 57.29577951, b.v('spread')))]),
    b.if(b.lt(b.v('wedge'), 180), [...beam(() => b.sub(b.v('course'), b.v('wedge')), '#8a3b33', 1)]),
  ]),
  b.costume('ship'), b.gotoXY(b.v('sx'), b.v('sy')), b.stamp(),
  b.set('q', 0),
  b.repeat(NK, [
    b.change('q', 1),
    b.set('x', b.add(GX, b.mul(b.item('ky', b.v('q')), CW))), b.set('y', b.sub(GY, b.mul(b.item('kx', b.v('q')), CW))),
    b.costume('klingon'), b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
    b.set('text', b.item('kzap', b.v('q'))), b.set('tx', b.add(b.v('x'), 12)), b.set('ty', b.add(b.v('y'), 9)), b.call('stamp text'),
    // the list on the right
    b.set('text', b.join(b.join(b.join('K', b.v('q')), b.join('  dist ', b.div(b.round(b.mul(b.item('kdist', b.v('q')), 10)), 10))),
      b.join('  hit ', b.item('kzap', b.v('q'))))),
    b.set('tx', 80), b.set('ty', b.sub(60, b.mul(b.v('q'), 20))), b.call('stamp text'),
  ]),
  b.set('text', b.join('course ', b.v('course'))), b.set('tx', 80), b.set('ty', 134), b.call('stamp text'),
  b.set('text', b.join('units ', b.v('units'))), b.set('tx', 80), b.set('ty', 114), b.call('stamp text'),
  b.set('text', b.join('spread ', b.v('spread'))), b.set('tx', 80), b.set('ty', 94), b.call('stamp text'),
  b.set('text', b.join('rho ', b.div(b.round(b.mul(b.v('rho'), 100)), 100))), b.set('tx', 80), b.set('ty', 74), b.call('stamp text'),
  b.set('text', b.join('left in bank ', b.v('left'))), b.set('tx', 80), b.set('ty', -22), b.call('stamp text'),
  b.ifElse(b.eq(b.v('mode'), 0), [b.set('text', 'as the code does:')], [b.set('text', 'as the comment says:')]),
  b.set('tx', 80), b.set('ty', -58), b.call('stamp text'),
  b.ifElse(b.eq(b.v('mode'), 0), [b.set('text', 'cos(d x spread + 0.3)')], [b.set('text', 'cos(d x spread) + 0.3')]),
  b.set('tx', 80), b.set('ty', -76), b.call('stamp text'),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:().,-+'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#d8f3ff">${ch}</text>`);
const stars = Array.from({ length: 70 }, (_, i) => `<circle cx="${(i * 97) % 480}" cy="${(i * 53 + 17) % 360}" r="${i % 5 ? 0.6 : 1.1}" fill="#cfe9ff" opacity="${0.3 + (i % 4) * 0.15}"/>`).join('');
const grid = Array.from({ length: N + 1 }, (_, i) => `<path d="M${20} ${26 + i * CW} L${20 + N * CW} ${26 + i * CW} M${20 + i * CW} 26 L${20 + i * CW} ${26 + N * CW}" stroke="#2b5a78" stroke-width="0.7"/>`).join('');
const labels = Array.from({ length: N }, (_, i) => `<text x="${34 + i * CW}" y="${26 + N * CW + 12}" text-anchor="middle" font-family="Sans Serif" font-size="8" fill="#6fa8c8">${i}</text><text x="12" y="${43 + i * CW}" text-anchor="middle" font-family="Sans Serif" font-size="8" fill="#6fa8c8">${i}</text>`).join('');
const backdrop = svg(480, 360, `
  <rect width="480" height="360" fill="#050b18"/>${stars}
  <rect x="20" y="26" width="${N * CW}" height="${N * CW}" fill="#0a1c30" opacity="0.8"/>${grid}${labels}
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#9cc9e6" letter-spacing="0.5">← → COURSE · ↑ ↓ UNITS · s SPREAD · SPACE NEW RHO · c COMMENT OR CODE · n MOVE</text>
  <rect x="312" y="26" width="162" height="290" rx="6" fill="#0a1c30" stroke="#2b5a78"/>`);
const ship = svg(26, 26, '<g transform="translate(13 13)"><ellipse cy="-4" rx="8" ry="5" fill="#d8e6f0" stroke="#5b7c93"/><rect x="-2" y="-2" width="4" height="9" fill="#9fb6c6"/><rect x="-9" y="5" width="18" height="3" rx="1.5" fill="#9fb6c6"/></g>');
const klingon = svg(26, 26, '<g transform="translate(13 13)"><path d="M-11 4 L-3 -2 L0 -9 L3 -2 L11 4 L4 2 L0 8 L-4 2 Z" fill="#7ed957" stroke="#2c5a1c"/></g>');
const { bytes } = await p.write(`${HERE}trek.sb3`, {
  stage: { builder: s, costumes: [p.costume('space', backdrop, 240, 180)] },
  sprites: [
    { name: 'Phasers', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Scope', builder: b, visible: false, costumes: [p.costume('ship', ship, 13, 13), p.costume('klingon', klingon, 13, 13), ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (trek/make-sb3.mjs)',
});
console.log(`trek.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Phasers ${Object.keys(c.blocks).length}, Scope ${Object.keys(b.blocks).length}`);
