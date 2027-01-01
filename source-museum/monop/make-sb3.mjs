// Builds monop.sb3: rent() from BSD monop (rent.c), and the "spread" rule from buy_h() (houses.c).
// What you pay depends on the kind of square. A street: its base rent, doubled if the owner has the whole colour
// group, or its rent with houses from a table. A railroad: 25, doubled for each other railroad the owner has, done
// with a shift (25 << (num_rr - 1)). A utility: the dice times 4, or times 10 with both utilities.
// Houses must be built evenly: no street in a group may have two more houses than another.
//
//   node monop/make-sb3.mjs        -> monop/monop.sb3 (+ monop.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// the orange group from prop.dat: rent with 0, 1, 2, 3, 4 houses and a hotel; a house costs h_cost * 50 = 100
export const RENT = [[14, 70, 200, 550, 750, 950], [14, 70, 200, 550, 750, 950], [16, 80, 220, 600, 800, 1000]];
const X = [-186, -100, -14, 86, 180], CY = 70;

const p = createProject();
p.globals('busy', 'monop', 'rr', 'util', 'die1', 'die2', 'k', 'i', 'rnt', 'rr rent', 'util rent', 'message', 'spread', 'x', 'text', 'tx', 'ty', 'j');
p.lists('rent table', 'houses', 'street rent', 'temp');
p.listValues('rent table', RENT.flat());
p.listValues('houses', [0, 0, 0]);
p.listValues('street rent', [0, 0, 0]);
p.listValues('temp', [0, 0, 0]);
p.broadcasts('rent', 'draw');

// ---- Stage: keys and clicks ----------------------------------------------------------------------------------
const s = p.target();
const redo = () => [s.broadcastWait('rent'), s.broadcastWait('draw')];
const reset = () => [s.set('k', 0), s.repeat(3, [s.change('k', 1), s.replace('houses', s.v('k'), 0)]), s.set('message', 'click a street to build a house')];
s.script(s.whenFlag(), [s.set('busy', 1), s.set('monop', 1), s.set('rr', 1), s.set('util', 1), s.set('die1', 3), s.set('die2', 4), ...reset(), ...redo(), s.set('busy', 0)]);
s.script(s.whenKey('m'), [s.set('monop', s.sub(1, s.v('monop'))), s.if(s.eq(s.v('monop'), 0), reset()), ...redo()]);
s.script(s.whenKey('r'), [s.set('rr', s.add(s.mod(s.v('rr'), 4), 1)), ...redo()]);
s.script(s.whenKey('u'), [s.set('util', s.sub(3, s.v('util'))), ...redo()]);
s.script(s.whenKey('space'), [s.set('die1', s.rand(1, 6)), s.set('die2', s.rand(1, 6)), ...redo()]);
s.script(s.whenKey('n'), [...reset(), ...redo()]);
// buy_h(): one more house on the street you click, if the group stays even
s.script(s.whenStageClicked(), [
  s.if(s.and(s.gt(s.mouseY(), CY - 56), s.lt(s.mouseY(), CY + 56)), [
    s.set('k', s.add(s.round(s.div(s.sub(s.mouseX(), X[0]), X[1] - X[0])), 1)),
    s.if(s.and(s.gt(s.v('k'), 0), s.lt(s.v('k'), 4)), [
      s.ifElse(s.eq(s.v('monop'), 0), [s.set('message', 'you need the whole group to build')], [
        s.set('i', 0), s.repeat(3, [s.change('i', 1), s.replace('temp', s.v('i'), s.item('houses', s.v('i')))]),
        s.replace('temp', s.v('k'), s.add(s.item('temp', s.v('k')), 1)),
        s.set('spread', s.mathop('abs', s.sub(s.item('temp', 1), s.item('temp', 2)))),
        s.if(s.gt(s.mathop('abs', s.sub(s.item('temp', 1), s.item('temp', 3))), s.v('spread')), [s.set('spread', s.mathop('abs', s.sub(s.item('temp', 1), s.item('temp', 3))))]),
        s.if(s.gt(s.mathop('abs', s.sub(s.item('temp', 2), s.item('temp', 3))), s.v('spread')), [s.set('spread', s.mathop('abs', s.sub(s.item('temp', 2), s.item('temp', 3))))]),
        s.ifElse(s.gt(s.item('temp', s.v('k')), 5), [s.set('message', 'that is too many: a hotel is the most')], [
          s.ifElse(s.gt(s.v('spread'), 1), [s.set('message', 'that makes the spread too wide')], [
            s.replace('houses', s.v('k'), s.item('temp', s.v('k'))), s.set('message', 'built for 100'),
          ]),
        ]),
      ]),
      ...redo(),
    ]),
  ]),
]);

// ---- Banker: rent() -------------------------------------------------------------------------------------------
const c = p.target();
c.script(c.whenReceive('rent'), [
  // case PRPTY
  c.set('k', 0),
  c.repeat(3, [
    c.change('k', 1),
    c.ifElse(c.eq(c.v('monop'), 1), [
      c.ifElse(c.eq(c.item('houses', c.v('k')), 0), [
        c.set('rnt', c.mul(c.item('rent table', c.add(c.mul(c.sub(c.v('k'), 1), 6), 1)), 2)),        // rent[0] * 2
      ], [
        c.set('rnt', c.item('rent table', c.add(c.mul(c.sub(c.v('k'), 1), 6), c.add(c.item('houses', c.v('k')), 1)))),   // rent[houses]
      ]),
    ], [
      c.set('rnt', c.item('rent table', c.add(c.mul(c.sub(c.v('k'), 1), 6), 1))),                     // rent[0]
    ]),
    c.replace('street rent', c.v('k'), c.v('rnt')),
  ]),
  // case RR: rnt = 25; rnt <<= (num_rr - 1); a shift left by one is a doubling
  c.set('rr rent', 25), c.repeat(c.sub(c.v('rr'), 1), [c.set('rr rent', c.mul(c.v('rr rent'), 2))]),
  // case UTIL: the roll times 10 with both utilities, times 4 with one
  c.ifElse(c.eq(c.v('util'), 2), [c.set('util rent', c.mul(c.add(c.v('die1'), c.v('die2')), 10))], [c.set('util rent', c.mul(c.add(c.v('die1'), c.v('die2')), 4))]),
]);

// ---- Board: the picture ---------------------------------------------------------------------------------------------
const b = p.target({ 'q': 0, 'h': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
const centred = (textBlock, x, y) => [b.set('text', textBlock), b.set('tx', b.sub(x, b.mul(b.sub(b.lengthOf(b.v('text')), 1), 3.5))), b.set('ty', y), b.call('stamp text')];
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(),
  b.set('q', 0),
  b.repeat(3, [
    b.change('q', 1), b.set('x', b.add(X[0], b.mul(b.sub(b.v('q'), 1), X[1] - X[0]))),
    b.costumeNumber(b.join('street ', b.v('q'))), b.gotoXY(b.v('x'), CY), b.stamp(),
    b.if(b.eq(b.v('monop'), 0), [b.if(b.gt(b.v('q'), 1), [b.costume('not owned'), b.gotoXY(b.v('x'), CY), b.stamp()])]),
    b.ifElse(b.eq(b.item('houses', b.v('q')), 5), [b.costume('hotel'), b.gotoXY(b.v('x'), CY + 66), b.stamp()], [
      b.set('h', 0), b.repeat(b.item('houses', b.v('q')), [b.change('h', 1), b.costume('house'), b.gotoXY(b.add(b.sub(b.v('x'), 27), b.mul(b.v('h'), 11)), CY + 66), b.stamp()]),
    ]),
    ...centred(b.join('rent ', b.item('street rent', b.v('q'))), b.v('x'), CY - 68),
  ]),
  b.costume('railroad'), b.gotoXY(X[3], CY), b.stamp(),
  ...centred(b.join(b.v('rr'), ' of 4'), X[3], CY + 68),
  ...centred(b.join('rent ', b.v('rr rent')), X[3], CY - 68),
  b.costume('utility'), b.gotoXY(X[4], CY), b.stamp(),
  ...centred(b.join(b.v('util'), ' of 2'), X[4], CY + 68),
  b.costumeNumber(b.join('die ', b.v('die1'))), b.gotoXY(X[4] - 13, CY - 34), b.stamp(),
  b.costumeNumber(b.join('die ', b.v('die2'))), b.gotoXY(X[4] + 13, CY - 34), b.stamp(),
  ...centred(b.join('rent ', b.v('util rent')), X[4], CY - 68),
  // the working, in words
  b.set('text', b.v('message')), b.set('tx', -214), b.set('ty', -52), b.call('stamp text'),
  b.ifElse(b.eq(b.v('monop'), 1), [b.set('text', 'whole group: rent[0] x 2, or rent[houses]')], [b.set('text', 'one street alone: rent[0]')]),
  b.set('tx', -214), b.set('ty', -84), b.call('stamp text'),
  b.set('text', b.join(b.join('railroads: 25 << ', b.sub(b.v('rr'), 1)), b.join(' = ', b.v('rr rent')))), b.set('tx', -214), b.set('ty', -106), b.call('stamp text'),
  b.set('text', b.join(b.join(b.join('utilities: roll ', b.add(b.v('die1'), b.v('die2'))), b.join(' x ', b.add(4, b.mul(b.sub(b.v('util'), 1), 6)))), b.join(' = ', b.v('util rent')))),
  b.set('tx', -214), b.set('ty', -128), b.call('stamp text'),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const deed = (band, title, body = '') => svg(78, 110, `
  <rect x="1" y="1" width="76" height="108" rx="5" fill="#fbf7ec" stroke="#5c4f38" stroke-width="1.2"/>
  ${band ? `<rect x="5" y="5" width="68" height="24" rx="2" fill="${band}"/>` : ''}
  <text x="39" y="${band ? 21 : 18}" text-anchor="middle" font-family="Sans Serif" font-size="8.5" font-weight="bold" fill="${band ? '#fff' : '#3a3020'}">${title}</text>${body}`);
const TRAIN = '<g transform="translate(39 52)" fill="#3a3020"><rect x="-22" y="-10" width="30" height="16" rx="2"/><rect x="8" y="-16" width="12" height="22" rx="2"/><rect x="-18" y="-18" width="6" height="8"/><circle cx="-14" cy="10" r="5"/><circle cx="0" cy="10" r="5"/><circle cx="14" cy="10" r="5"/></g>';
const BULB = '<g transform="translate(39 50)"><circle cy="-4" r="13" fill="#f4c542" stroke="#3a3020" stroke-width="1.2"/><rect x="-6" y="9" width="12" height="8" fill="#8c8c8c" stroke="#3a3020"/></g>';
const PIPS = { 1: [[7, 7]], 2: [[4, 4], [10, 10]], 3: [[4, 4], [7, 7], [10, 10]], 4: [[4, 4], [10, 4], [4, 10], [10, 10]], 5: [[4, 4], [10, 4], [7, 7], [4, 10], [10, 10]], 6: [[4, 3.5], [10, 3.5], [4, 7], [10, 7], [4, 10.5], [10, 10.5]] };
const die = (n) => svg(22, 22, `<g transform="translate(1.5 1.5) scale(1.35)"><rect width="14" height="14" rx="3" fill="#fff" stroke="#5c4f38" stroke-width="0.6"/>${PIPS[n].map(([a, c2]) => `<circle cx="${a}" cy="${c2}" r="1.35" fill="#222"/>`).join('')}</g>`);
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:().<[],-='];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f5efe0">${ch.replace('<', '&lt;')}</text>`);
const backdrop = svg(480, 360, `
  <rect width="480" height="360" fill="#1c3b2c"/>
  <rect x="6" y="20" width="468" height="168" rx="8" fill="#2c5a40" stroke="#0e2418" stroke-width="3"/>
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#cfe3c6" letter-spacing="0.5">CLICK A STREET TO BUILD · m GROUP · r RAILROADS · u UTILITIES · SPACE ROLL · n CLEAR</text>
  <rect x="8" y="196" width="464" height="156" rx="6" fill="#0f2419"/>`);
const { bytes } = await p.write(`${HERE}monop.sb3`, {
  stage: { builder: s, costumes: [p.costume('table', backdrop, 240, 180)] },
  sprites: [
    { name: 'Banker', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [
      ...RENT.map((r, k) => p.costume('street ' + (k + 1), deed('#e0802c', 'ORANGE ' + (k + 1), ['rent', '1 house', '2 houses', '3 houses', '4 houses', 'hotel'].map((label, i) =>
        `<text x="8" y="${42 + i * 11}" font-family="Sans Serif" font-size="7.5" fill="#3a3020">${label}</text><text x="70" y="${42 + i * 11}" text-anchor="end" font-family="Sans Serif" font-size="7.5" fill="#3a3020">${r[i]}</text>`).join('')), 39, 55)),
      p.costume('not owned', svg(78, 110, '<rect x="1" y="1" width="76" height="108" rx="5" fill="#cfe3c6" opacity="0.75"/><text x="39" y="60" text-anchor="middle" font-family="Sans Serif" font-size="9" fill="#3a3020">someone else</text>'), 39, 55),
      p.costume('house', svg(10, 10, '<path d="M1 5 L5 1 L9 5 L9 9 L1 9 Z" fill="#2f9a4a" stroke="#134a22" stroke-width="0.8"/>'), 5, 5),
      p.costume('hotel', svg(30, 12, '<path d="M1 5 L15 1 L29 5 L29 11 L1 11 Z" fill="#c8362d" stroke="#5d1410" stroke-width="0.8"/>'), 15, 6),
      p.costume('railroad', deed(null, 'RAILROAD', TRAIN), 39, 55), p.costume('utility', deed(null, 'UTILITY', BULB), 39, 55),
      ...[1, 2, 3, 4, 5, 6].map((n) => p.costume('die ' + n, die(n), 11, 11)),
      ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7)),
    ] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (monop/make-sb3.mjs)',
});
console.log(`monop.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Banker ${Object.keys(c.blocks).length}, Board ${Object.keys(b.blocks).length}`);
