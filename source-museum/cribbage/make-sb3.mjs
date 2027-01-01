// Builds cribbage.sb3: how BSD cribbage(6) counts the "fifteens" in a hand. Every set of cards adding up to 15
// scores 2. Five cards have 31 non-empty sets, but fifteens() never lists them: it keeps a table of "how many ways
// can I make 1, 2 ... 15 so far" and updates it card by card (dynamic programming). The project also lists the
// sets the slow way, so you can see both give the same answer.
//
//   node cribbage/make-sb3.mjs        -> cribbage/cribbage.sb3 (+ cribbage.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const SUITS = ['S', 'H', 'D', 'C'];
const CARD_X = -176, CARD_GAP = 88, CARD_Y = 104, CELL_X = -224, CELL_W = 30, CELL_Y = -18;

const p = createProject();
p.globals('c', 'v', 'k', 'busy', 'card', 'mask', 'total', 'combo', 'fifteens', 'slow', 'shown', 'text', 'tx', 'ty', 'j', 'bits', 'step', 'sets');
p.lists('hand rank', 'hand suit', 'sums', 'nsums', 'found', 'dealt');
p.listValues('rank names', RANKS);
p.broadcasts('deal', 'draw');

// ---- Stage ------------------------------------------------------------------------------------------------------
const s = p.target();
// a famous hand first: 5 5 5 J with the 5 as starter, the best cribbage hand (8 fifteens = 16 points)
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('slow', 1),
  s.clear('hand rank'), s.clear('hand suit'), ...[[4, 0], [4, 1], [4, 2], [10, 3], [4, 3]].flatMap(([r, u]) => [s.addTo('hand rank', r), s.addTo('hand suit', u)]),
  s.broadcastWait('deal'), s.set('busy', 0),
]);
s.script(s.whenKey('space'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1),
    // five different cards from a shuffled deck
    s.clear('hand rank'), s.clear('hand suit'), s.clear('dealt'),
    s.repeat(5, [
      s.set('card', s.rand(0, 51)),
      s.repeatUntil(s.not(s.listContains('dealt', s.v('card'))), [s.set('card', s.rand(0, 51))]),
      s.addTo('dealt', s.v('card')), s.addTo('hand rank', s.mod(s.v('card'), 13)), s.addTo('hand suit', s.mathop('floor', s.div(s.v('card'), 13))),
    ]),
    s.broadcastWait('deal'), s.set('busy', 0),
  ]),
]);

// ---- Counter: fifteens() and the slow check -----------------------------------------------------------------------
const t = p.target();
t.script(t.whenReceive('deal'), [
  // i = 16; while (--i) { *np++ = 0; *sp++ = 0; }
  t.clear('sums'), t.clear('nsums'), t.repeat(15, [t.addTo('sums', 0), t.addTo('nsums', 0)]),
  t.clear('found'), t.set('sets', ''), t.set('shown', 0), t.broadcastWait('draw'),
  t.set('card', 0),
  t.repeat(5, [
    t.change('card', 1),
    t.set('c', t.add(t.item('hand rank', t.v('card')), 1)), t.if(t.gt(t.v('c'), 10), [t.set('c', 10)]), // face cards count 10
    t.replace('nsums', t.v('c'), t.add(t.item('nsums', t.v('c')), 1)), // one way to make c: this card alone
    // every old way to make v, plus this card, is a new way to make v + c
    t.set('v', 1),
    t.repeatUntil(t.gt(t.add(t.v('c'), t.v('v')), 15), [
      t.replace('nsums', t.add(t.v('c'), t.v('v')), t.add(t.item('nsums', t.add(t.v('c'), t.v('v'))), t.item('sums', t.v('v')))),
      t.change('v', 1),
    ]),
    t.set('k', 0), t.repeat(15, [t.change('k', 1), t.replace('sums', t.v('k'), t.item('nsums', t.v('k')))]),
    t.set('shown', t.v('card')),
    t.if(t.eq(t.v('slow'), 1), [t.broadcastWait('draw'), t.wait(0.6)]),
  ]),
  t.set('fifteens', t.item('sums', 15)),
  // the slow way, to check: try all 31 sets of the five cards (mask 1..31, one bit per card)
  t.set('mask', 0),
  t.repeat(31, [
    t.change('mask', 1), t.set('total', 0), t.set('bits', t.v('mask')), t.set('k', 0),
    t.repeat(5, [
      t.change('k', 1),
      t.if(t.eq(t.mod(t.v('bits'), 2), 1), [
        t.set('c', t.add(t.item('hand rank', t.v('k')), 1)), t.if(t.gt(t.v('c'), 10), [t.set('c', 10)]), t.change('total', t.v('c')),
      ]),
      t.set('bits', t.mathop('floor', t.div(t.v('bits'), 2))),
    ]),
    t.if(t.eq(t.v('total'), 15), [t.addTo('found', t.v('mask'))]),
  ]),
  t.broadcastWait('draw'),
]);

// ---- Table: the cards, the "ways to make" row and the list of fifteens -----------------------------------------------
const b = p.target({ 'x': 0, 'n': 0, 'bit': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', b.mul(8, b.div(b.block('looks_size'), 100))),
  ]),
]);
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.setSize(100),
  // the five cards; the ones already counted are lifted a little
  b.set('n', 0),
  b.repeat(5, [
    b.change('n', 1), b.set('x', b.add(CARD_X, b.mul(b.sub(b.v('n'), 1), CARD_GAP))),
    b.costumeNumber(b.join('card ', b.join(b.item('hand rank', b.v('n')), b.join(' ', b.item('hand suit', b.v('n')))))),
    b.ifElse(b.gt(b.v('n'), b.v('shown')), [b.block('looks_seteffectto', { inputs: { VALUE: b.num(45) }, fields: { EFFECT: ['GHOST', null] } }), b.gotoXY(b.v('x'), CARD_Y - 6)], [b.gotoXY(b.v('x'), CARD_Y + 4)]),
    b.stamp(), b.clearEffects(),
    b.if(b.eq(b.v('n'), 5), [b.setSize(80), b.set('text', 'starter'), b.set('tx', b.sub(b.v('x'), 24)), b.set('ty', 50), b.call('stamp text'), b.setSize(100)]),
  ]),
  // ways to make 1 .. 15
  b.set('n', 0),
  b.repeat(15, [
    b.change('n', 1), b.set('x', b.add(CELL_X, b.mul(b.sub(b.v('n'), 1), CELL_W))),
    b.ifElse(b.eq(b.v('n'), 15), [b.costume('cell 15')], [b.costume('cell')]), b.gotoXY(b.v('x'), CELL_Y), b.stamp(),
    b.setSize(70), b.set('text', b.v('n')), b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.lengthOf(b.v('text')), 1), 2.8))), b.set('ty', CELL_Y + 26), b.call('stamp text'),
    b.setSize(130), b.set('text', b.item('sums', b.v('n'))), b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.lengthOf(b.v('text')), 1), 5.2))), b.set('ty', CELL_Y), b.call('stamp text'),
    b.setSize(100),
  ]),
  // the fifteens found the slow way
  b.set('n', 0),
  b.repeat(b.len('found'), [
    b.change('n', 1), b.set('text', ''), b.set('bit', b.item('found', b.v('n'))), b.set('k', 0),
    b.repeat(5, [
      b.change('k', 1),
      b.if(b.eq(b.mod(b.v('bit'), 2), 1), [b.if(b.not(b.eq(b.v('text'), '')), [b.set('text', b.join(b.v('text'), '+'))]), b.set('text', b.join(b.v('text'), b.item('rank names', b.add(b.item('hand rank', b.v('k')), 1))))]),
      b.set('bit', b.mathop('floor', b.div(b.v('bit'), 2))),
    ]),
    b.set('tx', b.add(-222, b.mul(b.mod(b.sub(b.v('n'), 1), 4), 116))), b.set('ty', b.sub(-74, b.mul(b.mathop('floor', b.div(b.sub(b.v('n'), 1), 4)), 18))), b.call('stamp text'),
  ]),
  b.if(b.eq(b.v('shown'), 5), [
    b.setSize(120), b.set('text', b.join(b.join(b.item('sums', 15), ' fifteens = '), b.join(b.mul(2, b.item('sums', 15)), ' points'))),
    b.set('tx', -222), b.set('ty', -160), b.call('stamp text'), b.setSize(100),
  ]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const SUIT_PATH = {
  S: 'M0 -9 C 6 -3 10 0 10 4 C 10 8 5 9 2 6 L 3 11 L -3 11 L -2 6 C -5 9 -10 8 -10 4 C -10 0 -6 -3 0 -9 Z',
  H: 'M0 10 C -6 4 -11 0 -11 -4 C -11 -9 -4 -10 0 -5 C 4 -10 11 -9 11 -4 C 11 0 6 4 0 10 Z',
  D: 'M0 -11 L 8 0 L 0 11 L -8 0 Z',
  C: 'M0 -10 A4.5 4.5 0 1 1 -0.1 -10 Z M-5 -1 A4.5 4.5 0 1 1 -5.1 -1 Z M5 -1 A4.5 4.5 0 1 1 4.9 -1 Z M-2 2 L 2 2 L 3 11 L -3 11 Z',
};
const cardSvg = (r, u) => {
  const red = u === 'H' || u === 'D', ink = red ? '#c0392b' : '#1d2433', rank = RANKS[r];
  const pip = (x, y, sc) => `<g transform="translate(${x} ${y}) scale(${sc})"><path d="${SUIT_PATH[u]}" fill="${ink}"/></g>`;
  return svg(62, 86, `<rect x="1" y="1" width="60" height="84" rx="6" fill="#fffdf8" stroke="#b9b3a5" stroke-width="1.2"/>
    <text x="7" y="17" font-family="Serif" font-weight="bold" font-size="14" fill="${ink}">${rank}</text>${pip(11, 27, 0.5)}
    <g transform="rotate(180 31 43)"><text x="7" y="17" font-family="Serif" font-weight="bold" font-size="14" fill="${ink}">${rank}</text>${pip(11, 27, 0.5)}</g>
    ${r >= 10 ? `<rect x="16" y="22" width="30" height="42" rx="3" fill="${red ? '#f6d7d2' : '#d9dee8'}" stroke="${ink}" stroke-width="0.8"/><text x="31" y="50" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="22" fill="${ink}">${rank}</text>` : pip(31, 44, 1.6)}`);
};
const CH = [...'0123456789+=AJQKfifteenspointsstarter'];
const glyph = (ch) => svg(9, 15, `<text x="4.5" y="11" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="11" fill="#f4efe0">${ch}</text>`);
const cell = (gold) => svg(28, 34, `<rect x="1" y="1" width="26" height="32" rx="5" fill="${gold ? '#ffd166' : '#1f4d3a'}" stroke="${gold ? '#c98b00' : '#5c8f74'}" stroke-width="1.5" fill-opacity="${gold ? 0.9 : 1}"/>`);
const backdrop = svg(480, 360, `
  <defs><radialGradient id="felt" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#2f7a55"/><stop offset="1" stop-color="#174430"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#felt)"/>
  <rect x="6" y="6" width="468" height="348" rx="14" fill="none" stroke="#8a6238" stroke-width="6"/>
  <text x="16" y="157" font-family="Sans Serif" font-size="9" fill="#cfe8da" letter-spacing="1.5">WAYS TO MAKE EACH TOTAL WITH THE CARDS SO FAR</text>
  <text x="16" y="240" font-family="Sans Serif" font-size="9" fill="#cfe8da" letter-spacing="1.5">THE SETS THAT MAKE 15, FOUND THE SLOW WAY (ALL 31 TRIED)</text>
  <text x="466" y="348" text-anchor="end" font-family="Sans Serif" font-size="9" fill="#cfe8da">space: deal a new hand</text>`);
const { bytes } = await p.write(`${HERE}cribbage.sb3`, {
  stage: { builder: s, costumes: [p.costume('card table', backdrop, 240, 180)] },
  sprites: [
    { name: 'Counter', builder: t, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    {
      name: 'Table', builder: b, visible: false, costumes: [
        ...RANKS.flatMap((_, r) => SUITS.map((u, ui) => p.costume(`card ${r} ${ui}`, cardSvg(r, u), 31, 43))),
        p.costume('cell', cell(false), 14, 17), p.costume('cell 15', cell(true), 14, 17),
        ...[...new Set(CH)].map((c) => p.costume('g' + c, glyph(c), 4.5, 7.5)),
      ],
    },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (cribbage/make-sb3.mjs)',
});
console.log(`cribbage.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Counter ${Object.keys(t.blocks).length}, Table ${Object.keys(b.blocks).length}`);
