// Builds canfield.sb3: the move rules of BSD canfield (canfield.c). In Canfield the foundations do not start at the
// Ace: they start at a base card drawn at random, and count up "around the corner", King then Ace then 2.
// rankhigher() says whether a card may go on a foundation: same suit, one higher, where one higher than a King is an
// Ace. ranklower() and diffcolor() say whether it may go on a tableau pile: one lower, where one lower than an Ace is
// a King, and the other colour.
//
//   node canfield/make-sb3.mjs        -> canfield/canfield.sb3 (+ canfield.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const SUITS = ['spades', 'hearts', 'diamonds', 'clubs'];   // 2 and 3 are red
const X = [-165, -55, 55, 165], FY = 94, TY = -8, HX = -160, HY = -120;

const p = createProject();
p.globals('busy', 'base', 'rank', 'suit', 'k', 'ok', 'x', 'text', 'tx', 'ty', 'j', 'wrap');
p.lists('found', 'tab rank', 'tab suit', 'found ok', 'tab ok', 'rank names', 'xs');
p.listValues('xs', X);
p.listValues('found', [0, 0, 0, 0]);
p.listValues('tab rank', [0, 0, 0, 0]);
p.listValues('tab suit', [0, 0, 0, 0]);
p.listValues('found ok', [0, 0, 0, 0]);
p.listValues('tab ok', [0, 0, 0, 0]);
p.listValues('rank names', ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']);
p.broadcasts('judge', 'draw');

// ---- Stage: keys -----------------------------------------------------------------------------------------------
const s = p.target();
const redo = () => [s.broadcastWait('judge'), s.broadcastWait('draw')];
// a new deal: a base card, foundations some way up from it (possibly round the corner), four tableau piles
const deal = () => [
  s.set('base', s.rand(1, 13)),
  s.set('k', 0),
  s.repeat(4, [
    s.change('k', 1),
    s.ifElse(s.eq(s.rand(0, 4), 0), [s.replace('found', s.v('k'), 0)], [s.replace('found', s.v('k'), s.add(s.mod(s.add(s.sub(s.v('base'), 1), s.rand(0, 6)), 13), 1))]),
    s.replace('tab rank', s.v('k'), s.rand(1, 13)), s.replace('tab suit', s.v('k'), s.rand(1, 4)),
  ]),
];
s.script(s.whenFlag(), [s.set('busy', 1), ...deal(), s.set('rank', 1), s.set('suit', 2), s.replace('found', 2, 13), s.replace('tab rank', 1, 2), s.replace('tab suit', 1, 1), ...redo(), s.set('busy', 0)]);
s.script(s.whenKey('right arrow'), [s.set('rank', s.add(s.mod(s.v('rank'), 13), 1)), ...redo()]);
s.script(s.whenKey('left arrow'), [s.set('rank', s.add(s.mod(s.add(s.v('rank'), 11), 13), 1)), ...redo()]);
s.script(s.whenKey('up arrow'), [s.set('suit', s.add(s.mod(s.v('suit'), 4), 1)), ...redo()]);
s.script(s.whenKey('down arrow'), [s.set('suit', s.add(s.mod(s.add(s.v('suit'), 2), 4), 1)), ...redo()]);
s.script(s.whenKey('n'), [...deal(), ...redo()]);

// ---- Judge: rankhigher, samesuit, ranklower, diffcolor ----------------------------------------------------------------
const c = p.target();
const red = (suitReporter) => c.or(c.eq(suitReporter(), 2), c.eq(suitReporter(), 3));
c.script(c.whenReceive('judge'), [
  c.set('wrap', 0), c.set('k', 0),
  c.repeat(4, [
    c.change('k', 1),
    // foundation k holds suit k. Empty: only the base card starts it (fndbase() does that by itself in the game)
    c.ifElse(c.eq(c.item('found', c.v('k')), 0), [
      c.set('ok', c.and(c.eq(c.v('rank'), c.v('base')), c.eq(c.v('suit'), c.v('k')))),
    ], [
      // rankhigher(): on a King only an Ace; otherwise exactly one higher
      c.ifElse(c.eq(c.item('found', c.v('k')), 13), [c.set('ok', c.eq(c.v('rank'), 1))], [c.set('ok', c.eq(c.sub(c.v('rank'), 1), c.item('found', c.v('k'))))]),
      c.set('ok', c.and(c.eq(c.v('ok'), 'true'), c.eq(c.v('suit'), c.v('k')))),                                   // samesuit()
      c.if(c.and(c.eq(c.v('ok'), 'true'), c.eq(c.item('found', c.v('k')), 13)), [c.set('wrap', 1)]),
    ]),
    c.replace('found ok', c.v('k'), c.v('ok')),
    // ranklower(): under an Ace only a King; otherwise exactly one lower. diffcolor(): the other colour
    c.ifElse(c.eq(c.item('tab rank', c.v('k')), 1), [c.set('ok', c.eq(c.v('rank'), 13))], [c.set('ok', c.eq(c.add(c.v('rank'), 1), c.item('tab rank', c.v('k'))))]),
    c.if(c.and(c.eq(c.v('ok'), 'true'), c.eq(c.item('tab rank', c.v('k')), 1)), [c.set('wrap', 2)]),
    c.set('ok', c.and(c.eq(c.v('ok'), 'true'), c.not(c.eq(red(() => c.v('suit')), red(() => c.item('tab suit', c.v('k'))))))),
    c.replace('tab ok', c.v('k'), c.v('ok')),
  ]),
]);

// ---- Table: the picture ---------------------------------------------------------------------------------------------
const b = p.target({ 'q': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
const card = (rank, suit, x, y) => [b.costumeNumber(b.join(b.join('card ', rank), b.join(' ', suit))), b.gotoXY(x, y), b.stamp()];
const mark = (okReporter, x, y) => [b.ifElse(b.eq(okReporter, 'true'), [b.costume('yes')], [b.costume('no')]), b.gotoXY(x, y), b.stamp()];
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.set('q', 0),
  b.repeat(4, [
    b.change('q', 1), b.set('x', b.item('xs', b.v('q'))),
    b.ifElse(b.eq(b.item('found', b.v('q')), 0), [b.costumeNumber(b.join('empty ', b.v('q'))), b.gotoXY(b.v('x'), FY), b.stamp()], card(b.item('found', b.v('q')), b.v('q'), b.v('x'), FY)),
    ...mark(b.item('found ok', b.v('q')), b.add(b.v('x'), 34), FY + 40),
    ...card(b.item('tab rank', b.v('q')), b.item('tab suit', b.v('q')), b.v('x'), TY),
    ...mark(b.item('tab ok', b.v('q')), b.add(b.v('x'), 34), TY + 40),
  ]),
  ...card(b.v('rank'), b.v('suit'), HX, HY),
  b.set('text', b.join('base card: ', b.item('rank names', b.v('base')))), b.set('tx', -100), b.set('ty', -74), b.call('stamp text'),
  b.set('text', 'foundations count up from it, round the corner'), b.set('tx', -100), b.set('ty', -94), b.call('stamp text'),
  b.ifElse(b.eq(b.v('wrap'), 1), [b.set('text', 'this Ace may go on a King: after K comes A')], [
    b.ifElse(b.eq(b.v('wrap'), 2), [b.set('text', 'this King may go under an Ace: before A comes K')], [b.set('text', ' ')]),
  ]),
  b.set('tx', -100), b.set('ty', -126), b.call('stamp text'),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const SYM = { 1: '♠', 2: '♥', 3: '♦', 4: '♣' };
const NAMES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const face = (r, su) => {
  const col = su === 2 || su === 3 ? '#c0282d' : '#1d1d1d';
  return svg(64, 88, `<rect x="1" y="1" width="62" height="86" rx="6" fill="#fffdf6" stroke="#6b604a" stroke-width="1.2"/>
    <text x="7" y="19" font-family="Serif" font-size="16" font-weight="bold" fill="${col}">${NAMES[r - 1]}</text>
    <text x="7" y="33" font-family="Serif" font-size="14" fill="${col}">${SYM[su]}</text>
    <text x="32" y="64" text-anchor="middle" font-family="Serif" font-size="34" fill="${col}">${SYM[su]}</text>`);
};
const empty = (su) => svg(64, 88, `<rect x="2" y="2" width="60" height="84" rx="6" fill="none" stroke="#cfe3c8" stroke-width="1.5" stroke-dasharray="5 4"/><text x="32" y="56" text-anchor="middle" font-family="Serif" font-size="30" fill="#cfe3c8" opacity="0.6">${SYM[su]}</text>`);
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:(),.'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f3f0e0">${ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><radialGradient id="felt" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="#2e6b48"/><stop offset="1" stop-color="#143520"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#felt)"/>
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#cfe3c8" letter-spacing="0.5">← → RANK · ↑ ↓ SUIT OF YOUR CARD · n NEW DEAL</text>
  <text x="12" y="34" font-family="Sans Serif" font-size="10" fill="#cfe3c8">FOUNDATIONS: same suit, one higher</text>
  <text x="12" y="136" font-family="Sans Serif" font-size="10" fill="#cfe3c8">TABLEAU: one lower, other colour</text>
  <text x="12" y="250" font-family="Sans Serif" font-size="10" fill="#cfe3c8">YOUR CARD</text>`);
const tick = svg(22, 22, '<circle cx="11" cy="11" r="10" fill="#2fa35a" stroke="#fff" stroke-width="1.5"/><path d="M6 11 L10 15 L16 7" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>');
const cross = svg(22, 22, '<circle cx="11" cy="11" r="10" fill="#7a2a2a" stroke="#e6cfcf" stroke-width="1" opacity="0.85"/><path d="M7 7 L15 15 M15 7 L7 15" stroke="#f3dede" stroke-width="2.2" stroke-linecap="round"/>');
const { bytes } = await p.write(`${HERE}canfield.sb3`, {
  stage: { builder: s, costumes: [p.costume('felt', backdrop, 240, 180)] },
  sprites: [
    { name: 'Judge', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Table', builder: b, visible: false, costumes: [
      ...[1, 2, 3, 4].flatMap((su) => NAMES.map((_, r) => p.costume(`card ${r + 1} ${su}`, face(r + 1, su), 32, 44))),
      ...[1, 2, 3, 4].map((su) => p.costume('empty ' + su, empty(su), 32, 44)),
      p.costume('yes', tick, 11, 11), p.costume('no', cross, 11, 11),
      ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7)),
    ] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (canfield/make-sb3.mjs)',
});
console.log(`canfield.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Judge ${Object.keys(c.blocks).length}, Table ${Object.keys(b.blocks).length}`);
