// Builds tetris.sb3: BSD tetris(6)'s two neat ideas. The board is ONE long list with walls built in, so a neighbour is
// just an offset (-B_COLS is "above") and fits_in() never checks the edges. And every rotation of every piece is its own
// entry in a table of 19 shapes, each pointing to the next rotation: turning a piece is "shape = shapes[shape].rot".
//
//   node tetris/make-sb3.mjs        -> tetris/tetris.sb3 (+ tetris.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const B_COLS = 12, B_ROWS = 23, B_SIZE = B_COLS * B_ROWS, START = 1 * B_COLS + B_COLS / 2 - 1;
const TL = -B_COLS - 1, TC = -B_COLS, TR = -B_COLS + 1, ML = -1, MR = 1, BL = B_COLS - 1, BC = B_COLS, BR = B_COLS + 1;
// tetris/shapes.c: { rot, { off, off, off } }
export const SHAPES = [
  [7, [TL, TC, MR]], [8, [TC, TR, ML]], [9, [ML, MR, BC]], [3, [TL, TC, ML]], [12, [ML, BL, MR]], [15, [ML, BR, MR]], [18, [ML, MR, 2]],
  [0, [TC, ML, BL]], [1, [TC, MR, BR]], [10, [TC, MR, BC]], [11, [TC, ML, MR]], [2, [TC, ML, BC]], [13, [TC, BC, BR]], [14, [TR, ML, MR]],
  [4, [TL, TC, BC]], [16, [TR, TC, BC]], [17, [TL, MR, ML]], [5, [TC, BC, BL]], [6, [TC, BC, 2 * B_COLS]],
];
const RINGS = [[0, 7], [1, 8], [2, 9, 10, 11], [3], [4, 12, 13, 14], [5, 15, 16, 17], [6, 18]];
const COLOR_OF = []; RINGS.forEach((ring, k) => ring.forEach((sh) => { COLOR_OF[sh] = k + 2; }));
const COLORS = ['', '#5b6478', '#e74c3c', '#2ecc71', '#9b59b6', '#f1c40f', '#3498db', '#e67e22', '#1abc9c'];
const CELL = 14, BX = -228, BY = 174, TABLE_X = 30, TABLE_Y = 150;

const p = createProject();
p.globals('shape', 'next', 'pos', 'newpos', 'newshape', 'ok', 'k', 'i', 'j', 'base', 'full', 'rows', 'over', 'busy', 'gravity', 'delay', 'x', 'y', 'text', 'tx', 'ty', 'at', 'n');
p.lists('board', 'rot', 'off 1', 'off 2', 'off 3', 'color');
p.listValues('rot', SHAPES.map((s) => s[0]));
p.listValues('off 1', SHAPES.map((s) => s[1][0])); p.listValues('off 2', SHAPES.map((s) => s[1][1])); p.listValues('off 3', SHAPES.map((s) => s[1][2]));
p.listValues('color', COLOR_OF);
// where each shape sits in the table: one row per rotation ring
p.listValues('table shape', RINGS.flat()); p.listValues('table col', RINGS.flatMap((ring) => ring.map((_, k) => k))); p.listValues('table row', RINGS.flatMap((ring, r) => ring.map(() => r)));
p.broadcasts('new game', 'draw', 'fall');

// ---- Stage: keys and gravity -----------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('gravity', 1), s.set('delay', 0.5), s.broadcastWait('new game'), s.set('busy', 0),
  s.forever([
    s.wait(s.v('delay')),
    s.if(s.and(s.and(s.eq(s.v('gravity'), 1), s.eq(s.v('busy'), 0)), s.eq(s.v('over'), 0)), [s.set('busy', 1), s.broadcastWait('fall'), s.set('busy', 0)]),
  ]),
]);
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('new game'), s.set('busy', 0)])]);
s.script(s.whenKey('g'), [s.set('gravity', s.sub(1, s.v('gravity')))]);
p.broadcasts('try move', 'drop');
const key = (name, body) => s.script(s.whenKey(name), [s.if(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('over'), 0)), [s.set('busy', 1), ...body, s.set('busy', 0)])]);
key('left arrow', [s.set('newpos', s.sub(s.v('pos'), 1)), s.set('newshape', s.v('shape')), s.broadcastWait('try move')]);
key('right arrow', [s.set('newpos', s.add(s.v('pos'), 1)), s.set('newshape', s.v('shape')), s.broadcastWait('try move')]);
// up: the next rotation is simply the next entry named in the table
key('up arrow', [s.set('newpos', s.v('pos')), s.set('newshape', s.item('rot', s.add(s.v('shape'), 1))), s.broadcastWait('try move')]);
key('down arrow', [s.broadcastWait('fall')]);
key('space', [s.broadcastWait('drop')]);

// ---- Game: fits_in(), place(), elide() ---------------------------------------------------------------------------------
const g = p.target();
const cellAt = (offset) => g.item('board', g.add(g.add(g.v('newpos'), offset), 1)); // the list counts from 1, the board from 0
// My Block "fits": can shape "newshape" sit at "newpos"? No edge tests: the walls are cells of the board too
g.script(g.define('fits'), [
  g.set('ok', 0),
  g.if(g.and(g.and(g.eq(cellAt(0), 0), g.eq(cellAt(g.item('off 1', g.add(g.v('newshape'), 1))), 0)),
    g.and(g.eq(cellAt(g.item('off 2', g.add(g.v('newshape'), 1))), 0), g.eq(cellAt(g.item('off 3', g.add(g.v('newshape'), 1))), 0))), [g.set('ok', 1)]),
]);
// My Block "place": write the current shape into the board with colour n (0 takes it out again)
g.script(g.define('place'), [
  g.replace('board', g.add(g.v('pos'), 1), g.v('n')),
  g.replace('board', g.add(g.add(g.v('pos'), g.item('off 1', g.add(g.v('shape'), 1))), 1), g.v('n')),
  g.replace('board', g.add(g.add(g.v('pos'), g.item('off 2', g.add(g.v('shape'), 1))), 1), g.v('n')),
  g.replace('board', g.add(g.add(g.v('pos'), g.item('off 3', g.add(g.v('shape'), 1))), 1), g.v('n')),
]);
// My Block "elide": remove full rows, moving everything above down one row
g.script(g.define('elide'), [
  g.set('i', 1),
  g.repeat(20, [
    g.set('base', g.add(g.mul(g.v('i'), B_COLS), 1)), g.set('full', 1), g.set('j', 0),
    g.repeat(B_COLS - 2, [g.if(g.eq(g.item('board', g.add(g.add(g.v('base'), g.v('j')), 1)), 0), [g.set('full', 0)]), g.change('j', 1)]),
    g.if(g.eq(g.v('full'), 1), [
      g.change('rows', 1),
      // memset(&board[base], 0, B_COLS - 2), then while (--base != 0) board[base + B_COLS] = board[base];
      g.set('j', 0), g.repeat(B_COLS - 2, [g.replace('board', g.add(g.add(g.v('base'), g.v('j')), 1), 0), g.change('j', 1)]),
      g.change('base', -1),
      g.repeatUntil(g.eq(g.v('base'), 0), [g.replace('board', g.add(g.add(g.v('base'), B_COLS), 1), g.item('board', g.add(g.v('base'), 1))), g.change('base', -1)]),
    ]),
    g.change('i', 1),
  ]),
]);
g.script(g.define('new piece'), [
  g.set('shape', g.v('next')), g.set('next', g.rand(0, 18)), g.set('pos', START),
  g.set('newpos', g.v('pos')), g.set('newshape', g.v('shape')), g.call('fits'),
  g.if(g.eq(g.v('ok'), 0), [g.set('over', 1)]),
]);
g.script(g.whenReceive('new game'), [
  // setup_board(): the two bottom rows and the two side columns are wall
  g.clear('board'), g.set('i', B_SIZE),
  g.repeat(B_SIZE, [g.ifElse(g.or(g.not(g.gt(g.v('i'), 2 * B_COLS)), g.lt(g.mod(g.v('i'), B_COLS), 2)), [g.addTo('board', 1)], [g.addTo('board', 0)]), g.change('i', -1)]),
  g.set('rows', 0), g.set('over', 0), g.set('next', g.rand(0, 18)), g.call('new piece'), g.broadcastWait('draw'),
]);
g.script(g.whenReceive('try move'), [g.call('fits'), g.if(g.eq(g.v('ok'), 1), [g.set('pos', g.v('newpos')), g.set('shape', g.v('newshape'))]), g.broadcastWait('draw')]);
// fall one row; if it cannot, the piece lands: write it in, elide full rows, next piece
g.script(g.whenReceive('fall'), [
  g.set('newpos', g.add(g.v('pos'), B_COLS)), g.set('newshape', g.v('shape')), g.call('fits'),
  g.ifElse(g.eq(g.v('ok'), 1), [g.set('pos', g.v('newpos'))], [g.set('n', g.item('color', g.add(g.v('shape'), 1))), g.call('place'), g.call('elide'), g.call('new piece')]),
  g.broadcastWait('draw'),
]);
g.script(g.whenReceive('drop'), [
  g.set('ok', 1), g.set('newshape', g.v('shape')),
  g.repeatUntil(g.eq(g.v('ok'), 0), [g.set('newpos', g.add(g.v('pos'), B_COLS)), g.call('fits'), g.if(g.eq(g.v('ok'), 1), [g.set('pos', g.v('newpos'))])]),
  g.broadcastWait('fall'),
]);

// ---- Screen ------------------------------------------------------------------------------------------------------------
const d = p.target({ 'cell': 0, 'sh': 0, 'col': 0, 'rw': 0, 'q': 0, 'off': 0, 'mx': 0, 'my': 0 });
d.script(d.define('stamp text'), [
  d.set('j', 0),
  d.repeat(d.lengthOf(d.v('text')), [
    d.change('j', 1),
    d.if(d.not(d.eq(d.letterOf(d.v('j'), d.v('text')), ' ')), [d.costumeNumber(d.join('g', d.letterOf(d.v('j'), d.v('text')))), d.gotoXY(d.v('tx'), d.v('ty')), d.stamp()]),
    d.change('tx', 7),
  ]),
]);
// a mini shape (cells of 7 px) for the table: centre plus its three offsets, turned into (column, row)
const miniShape = (shapeVar, x, y) => [
  d.set('mx', x), d.set('my', y),
  d.costumeNumber(d.join('mini ', d.item('color', d.add(d.v(shapeVar), 1)))), d.gotoXY(d.v('mx'), d.v('my')), d.stamp(),
  ...[1, 2, 3].flatMap((k) => [
    d.set('off', d.item(`off ${k}`, d.add(d.v(shapeVar), 1))),
    d.set('rw', d.round(d.div(d.v('off'), B_COLS))), d.set('col', d.sub(d.v('off'), d.mul(d.v('rw'), B_COLS))),
    d.gotoXY(d.add(d.v('mx'), d.mul(d.v('col'), 7)), d.sub(d.v('my'), d.mul(d.v('rw'), 7))), d.stamp(),
  ]),
];
d.script(d.whenFlag(), [d.hide()]);
d.script(d.whenReceive('draw'), [d.call('draw')]);
d.script(d.define('draw'), [
  d.clearPen(),
  // rows 1..22 of the board list, walls included; the falling piece is drawn over it
  d.set('cell', B_COLS),
  d.repeat(B_SIZE - B_COLS, [
    d.set('x', d.add(BX, d.mul(d.mod(d.v('cell'), B_COLS), CELL))), d.set('y', d.sub(BY, d.mul(d.mathop('floor', d.div(d.v('cell'), B_COLS)), CELL))),
    d.if(d.gt(d.item('board', d.add(d.v('cell'), 1)), 0), [d.costumeNumber(d.join('cell ', d.item('board', d.add(d.v('cell'), 1)))), d.gotoXY(d.v('x'), d.v('y')), d.stamp()]),
    d.change('cell', 1),
  ]),
  d.if(d.eq(d.v('over'), 0), [
    d.costumeNumber(d.join('cell ', d.item('color', d.add(d.v('shape'), 1)))),
    d.set('at', d.v('pos')), d.gotoXY(d.add(BX, d.mul(d.mod(d.v('at'), B_COLS), CELL)), d.sub(BY, d.mul(d.mathop('floor', d.div(d.v('at'), B_COLS)), CELL))), d.stamp(),
    ...[1, 2, 3].flatMap((k) => [d.set('at', d.add(d.v('pos'), d.item(`off ${k}`, d.add(d.v('shape'), 1)))),
      d.gotoXY(d.add(BX, d.mul(d.mod(d.v('at'), B_COLS), CELL)), d.sub(BY, d.mul(d.mathop('floor', d.div(d.v('at'), B_COLS)), CELL))), d.stamp()]),
  ]),
  // the table of 19 shapes, one row per rotation ring; the falling one is framed
  d.set('q', 0),
  d.repeat(19, [
    d.change('q', 1), d.set('sh', d.item('table shape', d.v('q'))),
    d.set('x', d.add(TABLE_X + 24, d.mul(d.item('table col', d.v('q')), 46))), d.set('y', d.sub(TABLE_Y - 12, d.mul(d.item('table row', d.v('q')), 40))),
    d.if(d.eq(d.v('shape'), d.v('sh')), [d.costume('frame'), d.gotoXY(d.v('x'), d.sub(d.v('y'), 2)), d.stamp()]),
    d.set('text', d.v('sh')), d.set('tx', d.sub(d.v('x'), 20)), d.set('ty', d.add(d.v('y'), 12)), d.call('stamp text'),
    ...miniShape('sh', d.v('x'), d.v('y')),
  ]),
  d.set('text', d.join('rows ', d.v('rows'))), d.set('tx', -40), d.set('ty', 150), d.call('stamp text'),
  d.set('text', 'next'), d.set('tx', -40), d.set('ty', 120), d.call('stamp text'),
  ...miniShape('next', -26, 94),
  d.if(d.eq(d.v('over'), 1), [d.set('text', 'game over'), d.set('tx', -40), d.set('ty', 50), d.call('stamp text'), d.set('text', 'n: again'), d.set('tx', -40), d.set('ty', 30), d.call('stamp text')]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const cellSvg = (c) => svg(14, 14, c === 1 ? '<rect x="0.5" y="0.5" width="13" height="13" fill="#5b6478" stroke="#3d4456"/><path d="M1 4 H13 M1 9 H13 M5 1 V4 M9 4 V9 M4 9 V13" stroke="#3d4456" stroke-width="0.7"/>'
  : `<rect x="0.5" y="0.5" width="13" height="13" rx="2" fill="${COLORS[c]}" stroke="#00000055"/><rect x="2" y="2" width="10" height="3" rx="1" fill="#ffffff" opacity="0.35"/>`);
const mini = (c) => svg(7, 7, `<rect x="0.3" y="0.3" width="6.4" height="6.4" rx="1" fill="${COLORS[c]}"/>`);
const CH = [...'abcdefghijklmnopqrstuvwxyz0123456789:'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#e8eef8">${ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1b2133"/><stop offset="1" stop-color="#0c0f18"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <rect x="${240 + BX - 7 + CELL}" y="${180 - BY - 7 + CELL}" width="${(B_COLS - 2) * CELL}" height="${20 * CELL}" fill="#0a0d15"/>
  <rect x="262" y="14" width="212" height="300" rx="8" fill="#141a28" stroke="#2f3a55"/>
  <text x="270" y="28" font-family="Sans Serif" font-size="8" fill="#8ea3c7" letter-spacing="1">THE 19 SHAPES · UP GOES ALONG A ROW</text>
  <text x="200" y="338" font-family="Sans Serif" font-size="9" fill="#8ea3c7">← → move · ↑ turn · ↓ down · space drop · g gravity · n new</text>`);
const frame = svg(44, 38, '<rect x="1" y="1" width="42" height="36" rx="5" fill="#ffd166" fill-opacity="0.15" stroke="#ffd166" stroke-width="1.5"/>');
const { bytes } = await p.write(`${HERE}tetris.sb3`, {
  stage: { builder: s, costumes: [p.costume('arcade', backdrop, 240, 180)] },
  sprites: [
    { name: 'Game', builder: g, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Screen', builder: d, visible: false, costumes: [...[1, 2, 3, 4, 5, 6, 7, 8].map((c) => p.costume('cell ' + c, cellSvg(c), 7, 7)), ...[2, 3, 4, 5, 6, 7, 8].map((c) => p.costume('mini ' + c, mini(c), 3.5, 3.5)), p.costume('frame', frame, 22, 19), ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (tetris/make-sb3.mjs)',
});
console.log(`tetris.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Game ${Object.keys(g.blocks).length}, Screen ${Object.keys(d.blocks).length}`);
