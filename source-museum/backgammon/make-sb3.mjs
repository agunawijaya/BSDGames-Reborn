// Builds backgammon.sb3: canhit() from BSD backgammon's odds.c. The computer wants to know how likely a lone
// checker (a "blot") is to be hit. odds() marks cells in a 6 x 6 table of dice rolls, and count() adds the table up.
// A blot within 6 of an enemy checker can be hit directly by any roll showing that number: a whole row and a whole
// column. Further away, it takes both dice together, and only if the point in between is open. But the C guards that
// part with a condition that can never be true, so those combination shots are never counted. Press f to fix it.
//
//   node backgammon/make-sb3.mjs        -> backgammon/backgammon.sb3 (+ backgammon.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const MAXD = 12;
const PX0 = -214, PW = 35;                  // point k (0 = the hitter) is drawn at x = PX0 + k * PW
const CX0 = -150, CY0 = -14, CW = 26;        // dice table: cell (row r, column c), r and c 0..5

const p = createProject();
p.globals('d', 'fixed', 'busy', 'i', 'k', 'cell', 'rolls', 'total', 'x', 'y', 'text', 'tx', 'ty', 'j', 'v');
p.lists('table', 'blocked');
p.listValues('table', Array(36).fill(0));
p.listValues('blocked', Array(MAXD).fill(0));
p.broadcasts('count', 'draw');

// ---- Stage: keys and clicks ----------------------------------------------------------------------------------
const s = p.target();
const redo = () => [s.broadcastWait('count'), s.broadcastWait('draw')];
const clearBlocks = () => [s.set('k', 0), s.repeat(MAXD, [s.change('k', 1), s.replace('blocked', s.v('k'), 0)])];
s.script(s.whenFlag(), [s.set('busy', 1), s.set('d', 8), s.set('fixed', 0), ...clearBlocks(), ...redo(), s.set('busy', 0)]);
s.script(s.whenKey('right arrow'), [s.if(s.lt(s.v('d'), MAXD), [s.change('d', 1), ...redo()])]);
s.script(s.whenKey('left arrow'), [s.if(s.gt(s.v('d'), 1), [s.change('d', -1), ...redo()])]);
s.script(s.whenKey('f'), [s.set('fixed', s.sub(1, s.v('fixed'))), ...redo()]);
s.script(s.whenKey('n'), [...clearBlocks(), ...redo()]);
// click a point between the two checkers to put an enemy checker on it (or take it away)
s.script(s.whenStageClicked(), [
  s.if(s.and(s.gt(s.mouseY(), 52), s.lt(s.mouseY(), 158)), [
    s.set('k', s.round(s.div(s.sub(s.mouseX(), PX0), PW))),
    s.if(s.and(s.gt(s.v('k'), 0), s.lt(s.v('k'), s.v('d'))), [s.replace('blocked', s.v('k'), s.sub(1, s.item('blocked', s.v('k')))), ...redo()]),
  ]),
]);

// ---- Counter: odds(), count(), canhit() ----------------------------------------------------------------------------
const c = p.target();
// odds(r1, r2, 1) adds 1 to table[r1][r2] and to table[r2][r1]; with r2 = 0, to a whole row and a whole column
const addCell = (r, col) => c.replace('table', c.add(c.mul(c.sub(r(), 1), 6), col()), c.add(c.item('table', c.add(c.mul(c.sub(r(), 1), 6), col())), 1));
c.script(c.whenReceive('count'), [
  c.set('cell', 0), c.repeat(36, [c.change('cell', 1), c.replace('table', c.v('cell'), 0)]),   // odds(0, 0, 0)
  // a direct shot: any roll with a d on either die
  c.if(c.lt(c.v('d'), 7), [c.set('i', 0), c.repeat(6, [c.change('i', 1), addCell(() => c.v('i'), () => c.v('d')), addCell(() => c.v('d'), () => c.v('i'))])]),
  // the combination shots: as written, the guard can never be true, so only the fixed version gets here
  c.if(c.eq(c.v('fixed'), 1), [
    c.set('k', 0),
    c.repeat(c.sub(c.v('d'), 1), [
      c.change('k', 1),
      c.if(c.and(c.and(c.lt(c.v('k'), 7), c.lt(c.sub(c.v('d'), c.v('k')), 7)),
        c.or(c.eq(c.item('blocked', c.v('k')), 0), c.eq(c.item('blocked', c.sub(c.v('d'), c.v('k'))), 0))), [
        addCell(() => c.v('k'), () => c.sub(c.v('d'), c.v('k'))), addCell(() => c.sub(c.v('d'), c.v('k')), () => c.v('k')),
      ]),
    ]),
  ]),
  // count(): the sum of the table; and, for comparison, how many different rolls hit at all
  c.set('total', 0), c.set('rolls', 0), c.set('cell', 0),
  c.repeat(36, [c.change('cell', 1), c.change('total', c.item('table', c.v('cell'))), c.if(c.gt(c.item('table', c.v('cell')), 0), [c.change('rolls', 1)])]),
]);

// ---- Board: the picture ---------------------------------------------------------------------------------------------
const b = p.target({ 'q': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(),
  // points beyond the blot are dimmed
  b.set('q', b.v('d')), b.repeat(b.sub(MAXD, b.v('d')), [b.change('q', 1), b.costume('shade'), b.gotoXY(b.add(PX0, b.mul(b.v('q'), PW)), 106), b.stamp()]),
  b.costume('hitter'), b.gotoXY(PX0, 138), b.stamp(), b.gotoXY(PX0, 116), b.stamp(),
  b.costume('blot'), b.gotoXY(b.add(PX0, b.mul(b.v('d'), PW)), 138), b.stamp(),
  b.set('q', 0),
  b.repeat(b.sub(b.v('d'), 1), [b.change('q', 1), b.if(b.eq(b.item('blocked', b.v('q')), 1), [b.costume('enemy'), b.gotoXY(b.add(PX0, b.mul(b.v('q'), PW)), 138), b.stamp()])]),
  // the table
  b.set('q', 0),
  b.repeat(36, [
    b.change('q', 1),
    b.set('v', b.item('table', b.v('q'))),
    b.set('x', b.add(CX0, b.mul(b.mod(b.sub(b.v('q'), 1), 6), CW))), b.set('y', b.sub(CY0, b.mul(b.mathop('floor', b.div(b.sub(b.v('q'), 1), 6)), CW))),
    b.costumeNumber(b.join('cell ', b.v('v'))), b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
    b.if(b.gt(b.v('v'), 0), [b.set('text', b.v('v')), b.set('tx', b.v('x')), b.set('ty', b.v('y')), b.call('stamp text')]),
  ]),
  // what the computer concludes
  b.set('text', b.join('distance ', b.v('d'))), b.set('tx', 72), b.set('ty', -4), b.call('stamp text'),
  b.set('text', b.join(b.join('rolls that hit: ', b.v('rolls')), ' of 36')), b.set('tx', 72), b.set('ty', -30), b.call('stamp text'),
  b.set('text', b.join('count() says ', b.v('total'))), b.set('tx', 72), b.set('ty', -50), b.call('stamp text'),
  b.ifElse(b.eq(b.v('fixed'), 1), [b.set('text', 'combinations: counted')], [b.set('text', 'combinations: never')]),
  b.set('tx', 72), b.set('ty', -78), b.call('stamp text'),
  b.ifElse(b.eq(b.v('fixed'), 1), [b.set('text', '(fixed with f)')], [b.set('text', '(as written in odds.c)')]),
  b.set('tx', 72), b.set('ty', -96), b.call('stamp text'),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const checker = (fill, edge) => svg(26, 26, `<circle cx="13" cy="13" r="11.5" fill="${fill}" stroke="${edge}" stroke-width="1.5"/><circle cx="13" cy="13" r="7" fill="none" stroke="${edge}" stroke-width="0.8" opacity="0.6"/>`);
const cell = (n) => svg(27, 27, `<rect x="2" y="2" width="23" height="23" rx="4" fill="${['#20352a', '#2f8f57', '#52c27c', '#a6f0b8'][Math.min(n, 3)]}" stroke="#0d1f15"/>`);
const PIPS = { 1: [[7, 7]], 2: [[4, 4], [10, 10]], 3: [[4, 4], [7, 7], [10, 10]], 4: [[4, 4], [10, 4], [4, 10], [10, 10]], 5: [[4, 4], [10, 4], [7, 7], [4, 10], [10, 10]], 6: [[4, 3.5], [10, 3.5], [4, 7], [10, 7], [4, 10.5], [10, 10.5]] };
const die = (n, x, y) => `<g transform="translate(${x - 8} ${y - 8}) scale(1.15)"><rect width="14" height="14" rx="3" fill="#f3ead2" stroke="#8c7b55" stroke-width="0.6"/>${PIPS[n].map(([a, c2]) => `<circle cx="${a}" cy="${c2}" r="1.35" fill="#3a2b12"/>`).join('')}</g>`;
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:().'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f3ead2">${ch}</text>`);
// stage coordinates -> SVG: x + 240, 180 - y
const points = Array.from({ length: MAXD + 1 }, (_, k) => {
  const x = PX0 + k * PW + 240, col = k % 2 ? '#b5523b' : '#d9b36c';
  return `<path d="M${x - 16} 26 L${x + 16} 26 L${x} 118 Z" fill="${col}" opacity="0.9"/><text x="${x}" y="138" text-anchor="middle" font-family="Sans Serif" font-size="10" fill="#f3ead2">${k}</text>`;
}).join('');
const dice = [1, 2, 3, 4, 5, 6].map((n) => die(n, CX0 + (n - 1) * CW + 240, 180 - (CY0 + CW)) + die(n, CX0 - CW + 240, 180 - (CY0 - (n - 1) * CW))).join('');
const backdrop = svg(480, 360, `
  <rect width="480" height="360" fill="#2a1d12"/>
  <rect x="6" y="20" width="468" height="126" rx="8" fill="#3d6b47" stroke="#1d3a25" stroke-width="3"/>${points}${dice}
  <text x="12" y="13" font-family="Sans Serif" font-size="9" fill="#d9c79a" letter-spacing="1">CLICK A POINT TO BLOCK IT · ← → DISTANCE · f FIX THE BUG · n UNBLOCK</text>
  <rect x="300" y="166" width="172" height="120" rx="6" fill="#1f150c" stroke="#6b5530"/>
  <text x="306" y="300" font-family="Sans Serif" font-size="9" fill="#d9c79a">table: first die down, second across</text>
  <text x="12" y="352" font-family="Sans Serif" font-size="9" fill="#d9c79a">each cell is one of the 36 rolls; its number is how many times odds() added to it</text>`);
const { bytes } = await p.write(`${HERE}backgammon.sb3`, {
  stage: { builder: s, costumes: [p.costume('board', backdrop, 240, 180)] },
  sprites: [
    { name: 'Counter', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [
      p.costume('hitter', checker('#2b2b2b', '#c9c9c9'), 13, 13), p.costume('blot', checker('#f3ead2', '#8c7b55'), 13, 13),
      p.costume('enemy', checker('#f3ead2', '#8c7b55'), 13, 13), p.costume('shade', svg(34, 100, '<rect width="34" height="100" fill="#1a120a" opacity="0.6"/>'), 17, 50),
      ...[0, 1, 2, 3].map((n) => p.costume('cell ' + n, cell(n), 13.5, 13.5)), ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7)),
    ] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (backgammon/make-sb3.mjs)',
});
console.log(`backgammon.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Counter ${Object.keys(c.blocks).length}, Board ${Object.keys(b.blocks).length}`);
