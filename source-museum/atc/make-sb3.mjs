// Builds atc.sb3: air traffic control after BSD atc(6). Each plane has a square on the grid, a heading (8 directions)
// and an altitude (0..9). too_close() is a box test in three dimensions: two planes are in trouble if their altitudes,
// columns AND rows each differ by at most 1. A new plane may only enter where no plane is within 4. Each tick a plane
// turns at most 90 degrees towards its new heading and climbs or descends one level.
//
//   node atc/make-sb3.mjs        -> atc/atc.sb3 (+ atc.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const COLS = 22, ROWS = 16, DX = [0, 1, 1, 1, 0, -1, -1, -1], DY = [-1, -1, 0, 1, 1, 1, 0, -1];
const CELL = 16, GX = -232 + CELL / 2, GY = 158 - CELL / 2, MAX_PLANES = 6;

const p = createProject();
p.globals('tick', 'running', 'busy', 'selected', 'safe', 'lost', 'k', 'm', 'diff', 'close', 'tries', 'sx', 'sy', 'sd', 'next name', 'x', 'y', 'text', 'tx', 'ty', 'j',
  'best', 'ba', 'bb', 'gap', 'boom x', 'boom y', 'spawn');
p.lists('px', 'py', 'alt', 'dir', 'ndir', 'nalt', 'pname', 'dx', 'dy', 'names');
p.listValues('dx', DX); p.listValues('dy', DY); p.listValues('names', [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']);
p.broadcasts('new game', 'update', 'draw');

// ---- Stage: clock and commands ----------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('running', 1), s.set('spawn', 4), s.broadcastWait('new game'), s.set('busy', 0),
  s.forever([s.wait(1.2), s.if(s.and(s.and(s.eq(s.v('running'), 1), s.eq(s.v('busy'), 0)), s.eq(s.v('lost'), 0)), [s.set('busy', 1), s.broadcastWait('update'), s.set('busy', 0)])]),
]);
s.script(s.whenKey('p'), [s.set('running', s.sub(1, s.v('running'))), s.broadcastWait('draw')]);
s.script(s.whenKey('u'), [s.if(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('lost'), 0)), [s.set('busy', 1), s.broadcastWait('update'), s.set('busy', 0)])]);
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('new game'), s.set('busy', 0)])]);
// the selected plane: left/right ask for a new heading one point over, up/down a new altitude
const cmd = (key, body) => s.script(s.whenKey(key), [s.if(s.and(s.gt(s.v('selected'), 0), s.not(s.gt(s.v('selected'), s.len('px')))), [...body, s.broadcastWait('draw')])]);
cmd('left arrow', [s.replace('ndir', s.v('selected'), s.mod(s.add(s.item('ndir', s.v('selected')), 7), 8))]);
cmd('right arrow', [s.replace('ndir', s.v('selected'), s.mod(s.add(s.item('ndir', s.v('selected')), 1), 8))]);
cmd('up arrow', [s.if(s.lt(s.item('nalt', s.v('selected')), 9), [s.replace('nalt', s.v('selected'), s.add(s.item('nalt', s.v('selected')), 1))])]);
cmd('down arrow', [s.if(s.gt(s.item('nalt', s.v('selected')), 1), [s.replace('nalt', s.v('selected'), s.sub(s.item('nalt', s.v('selected')), 1))])]);
// click a plane to select it
s.script(s.whenStageClicked(), [
  s.set('sx', s.round(s.div(s.sub(s.mouseX(), GX), CELL))), s.set('sy', s.round(s.div(s.sub(GY, s.mouseY()), CELL))), s.set('k', 0),
  s.repeat(s.len('px'), [s.change('k', 1), s.if(s.and(s.lt(s.mathop('abs', s.sub(s.item('px', s.v('k')), s.v('sx'))), 2), s.lt(s.mathop('abs', s.sub(s.item('py', s.v('k')), s.v('sy'))), 2)), [s.set('selected', s.v('k'))])]),
  s.broadcastWait('draw'),
]);

// ---- Radar: update() and too_close() ------------------------------------------------------------------------------------
const r = p.target();
// too_close(a, b, gap): a box in three dimensions, not a circle
const tooClose = () => r.and(r.not(r.gt(r.mathop('abs', r.sub(r.item('alt', r.v('ba')), r.item('alt', r.v('bb')))), r.v('gap'))),
  r.and(r.not(r.gt(r.mathop('abs', r.sub(r.item('px', r.v('ba')), r.item('px', r.v('bb')))), r.v('gap'))),
    r.not(r.gt(r.mathop('abs', r.sub(r.item('py', r.v('ba')), r.item('py', r.v('bb')))), r.v('gap')))));
r.script(r.define('remove plane m'), [
  r.deleteAt('px', r.v('m')), r.deleteAt('py', r.v('m')), r.deleteAt('alt', r.v('m')), r.deleteAt('dir', r.v('m')), r.deleteAt('ndir', r.v('m')), r.deleteAt('nalt', r.v('m')), r.deleteAt('pname', r.v('m')),
  r.if(r.eq(r.v('selected'), r.v('m')), [r.set('selected', 0)]), r.if(r.gt(r.v('selected'), r.v('m')), [r.change('selected', -1)]),
]);
r.script(r.whenReceive('update'), [
  r.change('tick', 1), r.set('m', 0),
  r.repeat(r.len('px'), [
    r.change('m', 1),
    // pp->altitude += SGN(pp->new_altitude - pp->altitude)
    r.if(r.gt(r.item('nalt', r.v('m')), r.item('alt', r.v('m'))), [r.replace('alt', r.v('m'), r.add(r.item('alt', r.v('m')), 1))]),
    r.if(r.lt(r.item('nalt', r.v('m')), r.item('alt', r.v('m'))), [r.replace('alt', r.v('m'), r.sub(r.item('alt', r.v('m')), 1))]),
    // turn the short way round, at most two points (90 degrees) a tick
    r.set('diff', r.sub(r.item('ndir', r.v('m')), r.item('dir', r.v('m')))),
    r.if(r.gt(r.v('diff'), 4), [r.change('diff', -8)]), r.if(r.lt(r.v('diff'), -4), [r.change('diff', 8)]),
    r.if(r.gt(r.v('diff'), 2), [r.set('diff', 2)]), r.if(r.lt(r.v('diff'), -2), [r.set('diff', -2)]),
    r.replace('dir', r.v('m'), r.mod(r.add(r.item('dir', r.v('m')), r.v('diff')), 8)),
    r.replace('px', r.v('m'), r.add(r.item('px', r.v('m')), r.item('dx', r.add(r.item('dir', r.v('m')), 1)))),
    r.replace('py', r.v('m'), r.add(r.item('py', r.v('m')), r.item('dy', r.add(r.item('dir', r.v('m')), 1)))),
  ]),
  // planes that leave the screen have been handed on safely
  r.set('m', r.add(r.len('px'), 1)),
  r.repeat(r.len('px'), [
    r.change('m', -1),
    r.if(r.or(r.or(r.lt(r.item('px', r.v('m')), 0), r.gt(r.item('px', r.v('m')), COLS - 1)), r.or(r.lt(r.item('py', r.v('m')), 0), r.gt(r.item('py', r.v('m')), ROWS - 1))), [
      r.change('safe', 1), r.call('remove plane m'),
    ]),
  ]),
  // every pair: loss of separation?
  r.set('gap', 1), r.set('ba', 0),
  r.repeat(r.len('px'), [
    r.change('ba', 1), r.set('bb', r.v('ba')),
    r.repeat(r.sub(r.len('px'), r.v('ba')), [r.change('bb', 1), r.if(r.and(r.eq(r.v('lost'), 0), tooClose()), [
      r.set('lost', 1), r.set('boom x', r.div(r.add(r.item('px', r.v('ba')), r.item('px', r.v('bb'))), 2)), r.set('boom y', r.div(r.add(r.item('py', r.v('ba')), r.item('py', r.v('bb'))), 2)),
    ])]),
  ]),
  // sometimes a new plane: a random edge square, flying inwards at 7, but only if no plane is within 4
  r.if(r.and(r.eq(r.v('lost'), 0), r.and(r.eq(r.rand(1, r.v('spawn')), 1), r.lt(r.len('px'), MAX_PLANES))), [
    r.set('tries', 0), r.set('close', 1),
    r.repeatUntil(r.or(r.eq(r.v('close'), 0), r.eq(r.v('tries'), 8)), [
      r.change('tries', 1),
      r.ifElse(r.eq(r.rand(0, 1), 0), [r.set('sx', r.mul(r.rand(0, 1), COLS - 1)), r.set('sy', r.rand(2, ROWS - 3)), r.ifElse(r.eq(r.v('sx'), 0), [r.set('sd', 2)], [r.set('sd', 6)])],
        [r.set('sy', r.mul(r.rand(0, 1), ROWS - 1)), r.set('sx', r.rand(2, COLS - 3)), r.ifElse(r.eq(r.v('sy'), 0), [r.set('sd', 4)], [r.set('sd', 0)])]),
      r.addTo('px', r.v('sx')), r.addTo('py', r.v('sy')), r.addTo('alt', 7),
      r.set('close', 0), r.set('gap', 4), r.set('bb', r.len('px')), r.set('ba', 0),
      r.repeat(r.sub(r.len('px'), 1), [r.change('ba', 1), r.if(tooClose(), [r.set('close', 1)])]),
      r.deleteAt('px', r.len('px')), r.deleteAt('py', r.len('py')), r.deleteAt('alt', r.len('alt')),
    ]),
    r.if(r.eq(r.v('close'), 0), [
      r.addTo('px', r.v('sx')), r.addTo('py', r.v('sy')), r.addTo('alt', 7), r.addTo('nalt', 7), r.addTo('dir', r.v('sd')), r.addTo('ndir', r.v('sd')),
      r.addTo('pname', r.item('names', r.add(r.mod(r.v('next name'), 26), 1))), r.change('next name', 1),
    ]),
  ]),
  r.broadcastWait('draw'),
]);
r.script(r.whenReceive('new game'), [
  r.clear('px'), r.clear('py'), r.clear('alt'), r.clear('dir'), r.clear('ndir'), r.clear('nalt'), r.clear('pname'),
  r.set('tick', 0), r.set('safe', 0), r.set('lost', 0), r.set('selected', 0), r.set('next name', 0),
  // two planes to start with, on crossing courses
  ...[[0, 5, 2, 7], [10, 15, 0, 5]].flatMap(([x, y, d, a]) => [r.addTo('px', x), r.addTo('py', y), r.addTo('alt', a), r.addTo('nalt', a), r.addTo('dir', d), r.addTo('ndir', d),
    r.addTo('pname', r.item('names', r.add(r.v('next name'), 1))), r.change('next name', 1)]),
  r.set('selected', 1), r.broadcastWait('draw'),
]);

// ---- Scope: the radar picture -----------------------------------------------------------------------------------------
const d = p.target({ 'q': 0, 'w': 0 });
d.script(d.define('stamp text'), [
  d.set('j', 0),
  d.repeat(d.lengthOf(d.v('text')), [
    d.change('j', 1),
    d.if(d.not(d.eq(d.letterOf(d.v('j'), d.v('text')), ' ')), [d.costumeNumber(d.join('g', d.letterOf(d.v('j'), d.v('text')))), d.gotoXY(d.v('tx'), d.v('ty')), d.stamp()]),
    d.change('tx', 7),
  ]),
]);
d.script(d.whenFlag(), [d.hide()]);
d.script(d.whenReceive('draw'), [d.call('draw')]);
d.script(d.define('draw'), [
  d.clearPen(), d.set('q', 0),
  d.repeat(d.len('px'), [
    d.change('q', 1),
    d.set('x', d.add(GX, d.mul(d.item('px', d.v('q')), CELL))), d.set('y', d.sub(GY, d.mul(d.item('py', d.v('q')), CELL))),
    d.if(d.eq(d.v('q'), d.v('selected')), [d.costume('ring'), d.gotoXY(d.v('x'), d.v('y')), d.stamp()]),
    d.costumeNumber(d.join('plane ', d.item('dir', d.v('q')))), d.gotoXY(d.v('x'), d.v('y')), d.stamp(),
    d.set('text', d.join(d.item('pname', d.v('q')), d.item('alt', d.v('q')))), d.set('tx', d.add(d.v('x'), 10)), d.set('ty', d.add(d.v('y'), 8)), d.call('stamp text'),
  ]),
  d.if(d.eq(d.v('lost'), 1), [d.costume('boom'), d.gotoXY(d.add(GX, d.mul(d.v('boom x'), CELL)), d.sub(GY, d.mul(d.v('boom y'), CELL))), d.stamp()]),
  // the strip: every plane, where it is heading and at what height
  d.set('q', 0),
  d.repeat(d.len('px'), [
    d.change('q', 1),
    d.set('text', d.join(d.join(d.item('pname', d.v('q')), d.join('  alt ', d.item('alt', d.v('q')))), d.join(' to ', d.item('nalt', d.v('q'))))),
    d.set('tx', 136), d.set('ty', d.sub(140, d.mul(d.v('q'), 18))), d.call('stamp text'),
  ]),
  // the closest pair, measured the too_close() way: three separate gaps
  d.if(d.gt(d.len('px'), 1), [
    d.set('best', 999), d.set('ba', 0),
    d.repeat(d.len('px'), [d.change('ba', 1), d.set('bb', d.v('ba')), d.repeat(d.sub(d.len('px'), d.v('ba')), [d.change('bb', 1),
      d.set('w', d.mathop('abs', d.sub(d.item('px', d.v('ba')), d.item('px', d.v('bb'))))),
      d.if(d.gt(d.mathop('abs', d.sub(d.item('py', d.v('ba')), d.item('py', d.v('bb')))), d.v('w')), [d.set('w', d.mathop('abs', d.sub(d.item('py', d.v('ba')), d.item('py', d.v('bb')))))]),
      d.if(d.gt(d.mathop('abs', d.sub(d.item('alt', d.v('ba')), d.item('alt', d.v('bb')))), d.v('w')), [d.set('w', d.mathop('abs', d.sub(d.item('alt', d.v('ba')), d.item('alt', d.v('bb')))))]),
      d.if(d.lt(d.v('w'), d.v('best')), [d.set('best', d.v('w')), d.set('x', d.v('ba')), d.set('y', d.v('bb'))]),
    ])]),
    d.set('text', d.join('closest ', d.join(d.item('pname', d.v('x')), d.join(' ', d.item('pname', d.v('y')))))), d.set('tx', 136), d.set('ty', -40), d.call('stamp text'),
    d.set('text', d.join('across ', d.mathop('abs', d.sub(d.item('px', d.v('x')), d.item('px', d.v('y')))))), d.set('tx', 136), d.set('ty', -60), d.call('stamp text'),
    d.set('text', d.join('down ', d.mathop('abs', d.sub(d.item('py', d.v('x')), d.item('py', d.v('y')))))), d.set('tx', 136), d.set('ty', -78), d.call('stamp text'),
    d.set('text', d.join('height ', d.mathop('abs', d.sub(d.item('alt', d.v('x')), d.item('alt', d.v('y')))))), d.set('tx', 136), d.set('ty', -96), d.call('stamp text'),
  ]),
  d.set('text', d.join(d.join('safe ', d.v('safe')), d.join('  tick ', d.v('tick')))), d.set('tx', 136), d.set('ty', -124), d.call('stamp text'),
  d.if(d.eq(d.v('lost'), 1), [d.set('text', 'loss of'), d.set('tx', 136), d.set('ty', -146), d.call('stamp text'), d.set('text', 'separation!'), d.set('tx', 136), d.set('ty', -162), d.call('stamp text')]),
  d.if(d.and(d.eq(d.v('running'), 0), d.eq(d.v('lost'), 0)), [d.set('text', 'paused'), d.set('tx', 136), d.set('ty', -146), d.call('stamp text')]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const plane = (dirIdx) => svg(18, 18, `<g transform="rotate(${dirIdx * 45} 9 9)"><path d="M9 1 L10.6 7 L17 9.5 L10.6 10.5 L10 15 L12.5 17 L5.5 17 L8 15 L7.4 10.5 L1 9.5 L7.4 7 Z" fill="#b8f5c8" stroke="#0b3d1f" stroke-width="0.6"/></g>`);
const ring = svg(26, 26, '<circle cx="13" cy="13" r="11" fill="none" stroke="#ffd166" stroke-width="2" stroke-dasharray="4 3"/>');
const boom = svg(40, 40, '<circle cx="20" cy="20" r="14" fill="#ff9f43" opacity="0.55"/><path d="M20 4 L23 15 L34 11 L26 20 L36 27 L24 25 L22 36 L18 25 L6 29 L14 20 L5 12 L17 15 Z" fill="#ffd166" stroke="#e67e22" stroke-width="1"/>');
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!:'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#b8f5c8">${ch}</text>`);
const dots = Array.from({ length: COLS * ROWS }, (_, k) => `<circle cx="${16 + (k % COLS) * CELL}" cy="${30 + Math.floor(k / COLS) * CELL}" r="0.9" fill="#2f7a4a"/>`).join('');
const backdrop = svg(480, 360, `
  <defs><radialGradient id="scope" cx="40%" cy="45%" r="70%"><stop offset="0" stop-color="#0f3a22"/><stop offset="1" stop-color="#05160d"/></radialGradient></defs>
  <rect width="480" height="360" fill="#030a06"/>
  <rect x="6" y="20" width="${COLS * CELL + 4}" height="${ROWS * CELL + 4}" rx="6" fill="url(#scope)" stroke="#2f7a4a" stroke-width="2"/>${dots}
  <rect x="368" y="20" width="106" height="330" rx="6" fill="#071a10" stroke="#2f7a4a"/>
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#5fb37c" letter-spacing="1">CLICK A PLANE · ← → HEADING · ↑ ↓ ALTITUDE · p PAUSE · u STEP · n NEW</text>
  <text x="12" y="300" font-family="Sans Serif" font-size="9" fill="#5fb37c">too close = within 1 square across, 1 down AND 1 level up or down</text>`);
const { bytes } = await p.write(`${HERE}atc.sb3`, {
  stage: { builder: s, costumes: [p.costume('radar', backdrop, 240, 180)] },
  sprites: [
    { name: 'Radar', builder: r, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Scope', builder: d, visible: false, costumes: [...DX.map((_, k) => p.costume('plane ' + k, plane(k), 9, 9)), p.costume('ring', ring, 13, 13), p.costume('boom', boom, 20, 20), ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (atc/make-sb3.mjs)',
});
console.log(`atc.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Radar ${Object.keys(r.blocks).length}, Scope ${Object.keys(d.blocks).length}`);
