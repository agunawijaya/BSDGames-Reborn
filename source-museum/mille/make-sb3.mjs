// Builds mille.sb3: one piece of calcmove() from BSD mille (comp.c): which card the computer throws away when it
// cannot play, for the three repair cards. It counts cards. Each hazard (Out of Gas, Flat Tire, Accident) has 2 copies
// in the deck; each repair (Gasoline, Spare Tire, Repairs) has 6. A repair is worth
//     Numcards[hazard] * 6 + Numseen[repair] - Numseen[hazard],  divided by (copies in hand)^2,
// and 0 once more repairs are in hand than hazards are still out there. The lowest value is discarded.
//
//   node mille/make-sb3.mjs        -> mille/mille.sb3 (+ mille.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const HAND = 5, HAZARDS = 2, REPAIRS = 6;   // in the game the hand is 7 mixed cards; here, its repair cards
const CX0 = -160, CW = 80, CY = 52;

const p = createProject();
p.globals('busy', 'i', 't', 'curmin', 'nummin', 'tries', 'x', 'text', 'tx', 'ty', 'j', 'discarded');
p.lists('hand', 'value', 'seen hazard', 'seen repair', 'count', 'left', 'type names', 'hazard names');
p.listValues('left', [0, 0, 0]);
p.listValues('hand', [1, 2, 1, 3, 2]);
p.listValues('value', Array(HAND).fill(0));
p.listValues('seen hazard', [0, 1, 2]);
p.listValues('seen repair', [1, 0, 2]);
p.listValues('count', [0, 0, 0]);
p.listValues('type names', ['Gasoline', 'Spare Tire', 'Repairs']);
p.listValues('hazard names', ['Out of Gas', 'Flat Tire', 'Accident']);
p.broadcasts('think', 'draw');

// ---- Stage: keys --------------------------------------------------------------------------------------------------
const s = p.target();
const redo = () => [s.broadcastWait('think'), s.broadcastWait('draw')];
const cycle = (key, t) => s.script(s.whenKey(key), [s.replace('seen hazard', t, s.mod(s.add(s.item('seen hazard', t), 1), HAZARDS + 1)), ...redo()]);
s.script(s.whenFlag(), [s.set('busy', 1), s.set('discarded', 0), ...redo(), s.set('busy', 0)]);
cycle('1', 1); cycle('2', 2); cycle('3', 3);
// deal: a new hand and a new count of repairs already gone by
s.script(s.whenKey('d'), [
  s.set('i', 0), s.repeat(3, [s.change('i', 1), s.replace('seen repair', s.v('i'), s.rand(0, 3))]),
  s.set('i', 0), s.repeat(HAND, [s.change('i', 1), s.replace('hand', s.v('i'), s.rand(1, 3))]),
  s.set('discarded', 0), ...redo(),
]);
// discard the lowest card: it has now been seen, and a new card is drawn in its place
s.script(s.whenKey('space'), [
  s.set('t', s.item('hand', s.v('nummin'))), s.replace('seen repair', s.v('t'), s.add(s.item('seen repair', s.v('t')), 1)), s.set('discarded', s.v('t')),
  s.set('tries', 0),
  s.repeatUntil(s.or(s.gt(s.v('tries'), 20), s.lt(s.add(s.item('seen repair', s.v('t')), s.item('count', s.v('t'))), REPAIRS)), [s.change('tries', 1), s.set('t', s.rand(1, 3))]),
  s.replace('hand', s.v('nummin'), s.v('t')),
  ...redo(),
]);

// ---- Computer: calcmove(), the repair cards ------------------------------------------------------------------------
const c = p.target();
c.script(c.whenReceive('think'), [
  // count[]: how many of each repair are in hand
  c.set('t', 0), c.repeat(3, [c.change('t', 1), c.replace('count', c.v('t'), 0)]),
  c.set('i', 0), c.repeat(HAND, [c.change('i', 1), c.replace('count', c.item('hand', c.v('i')), c.add(c.item('count', c.item('hand', c.v('i'))), 1))]),
  // the C counts count[card] down as it goes; 'left' is that working copy, so 'count' stays whole for the picture
  c.set('t', 0), c.repeat(3, [c.change('t', 1), c.replace('left', c.v('t'), c.item('count', c.v('t')))]),
  c.set('curmin', 101), c.set('nummin', 0), c.set('i', 0),
  c.repeat(HAND, [
    c.change('i', 1), c.set('t', c.item('hand', c.v('i'))),
    c.ifElse(c.or(c.eq(c.item('seen hazard', c.v('t')), HAZARDS), c.gt(c.add(c.item('seen hazard', c.v('t')), c.item('left', c.v('t'))), HAZARDS)), [
      c.replace('value', c.v('i'), 0),                          // more repairs than hazards left: this one is spare
    ], [
      c.replace('value', c.v('i'), c.mathop('floor', c.div(c.sub(c.add(HAZARDS * 6, c.item('seen repair', c.v('t'))), c.item('seen hazard', c.v('t'))),
        c.mul(c.item('left', c.v('t')), c.item('left', c.v('t')))))),
    ]),
    c.replace('left', c.v('t'), c.sub(c.item('left', c.v('t')), 1)),
    c.if(c.not(c.gt(c.item('value', c.v('i')), c.v('curmin'))), [c.set('nummin', c.v('i')), c.set('curmin', c.item('value', c.v('i')))]),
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
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.set('q', 0),
  b.repeat(HAND, [
    b.change('q', 1), b.set('x', b.add(CX0, b.mul(b.sub(b.v('q'), 1), CW))),
    b.costumeNumber(b.item('type names', b.item('hand', b.v('q')))), b.gotoXY(b.v('x'), CY), b.stamp(),
    b.set('text', b.item('value', b.v('q'))), b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.lengthOf(b.v('text')), 1), 3.5))), b.set('ty', -6), b.call('stamp text'),
  ]),
  b.costume('marker'), b.gotoXY(b.add(CX0, b.mul(b.sub(b.v('nummin'), 1), CW)), 52), b.stamp(),
  // the count behind it
  b.set('q', 0),
  b.repeat(3, [
    b.change('q', 1),
    b.set('ty', b.sub(-62, b.mul(b.sub(b.v('q'), 1), 24))),
    b.set('text', b.item('hazard names', b.v('q'))), b.set('tx', -218), b.call('stamp text'),
    b.set('text', b.join(b.join(b.item('seen hazard', b.v('q')), ' of 2 gone   '), b.item('type names', b.v('q')))), b.set('tx', -124), b.call('stamp text'),
    b.set('text', b.join(b.join(b.item('seen repair', b.v('q')), ' of 6 gone   in hand '), b.item('count', b.v('q')))), b.set('tx', 60), b.call('stamp text'),
  ]),
  b.if(b.gt(b.v('discarded'), 0), [b.set('text', b.join('just thrown away: ', b.item('type names', b.v('discarded')))), b.set('tx', -218), b.set('ty', -148), b.call('stamp text')]),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const card = (title, colour, icon) => svg(58, 84, `
  <rect x="1" y="1" width="56" height="82" rx="6" fill="#fbf6e9" stroke="#6b5a3a" stroke-width="1.2"/>
  <rect x="5" y="5" width="48" height="56" rx="4" fill="${colour}"/>
  <g transform="translate(29 33)" fill="#fbf6e9" stroke="#fbf6e9">${icon}</g>
  <text x="29" y="76" text-anchor="middle" font-family="Sans Serif" font-size="8.5" font-weight="bold" fill="#3a2f1d">${title}</text>`);
const PUMP = '<rect x="-10" y="-14" width="14" height="26" rx="2" stroke="none"/><rect x="-7" y="-11" width="8" height="7" fill="#2f6db3" stroke="none"/><path d="M4 -8 L10 -4 L10 8 L7 10" fill="none" stroke-width="2.2"/>';
const TIRE = '<circle r="15" fill="none" stroke-width="6"/><circle r="4" stroke="none"/>';
const WRENCH = '<g transform="rotate(-45)"><rect x="-3" y="-8" width="6" height="22" rx="2" stroke="none"/><path d="M-9 -12 A9 9 0 1 1 9 -12 L4 -12 L4 -6 L-4 -6 L-4 -12 Z" stroke="none"/></g>';
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:().-'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#fbf6e9">${ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><radialGradient id="felt" cx="50%" cy="35%" r="75%"><stop offset="0" stop-color="#2f6b45"/><stop offset="1" stop-color="#16361f"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#felt)"/>
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#cfe3c8" letter-spacing="0.5">IT CANNOT PLAY, SO IT DISCARDS · 1 2 3 HAZARDS GONE BY · SPACE DISCARD · d DEAL</text>
  <text x="12" y="38" font-family="Sans Serif" font-size="10" fill="#cfe3c8">its hand of repair cards, and what each one is worth to it:</text>
  <rect x="8" y="228" width="464" height="84" rx="6" fill="#0f2a17" opacity="0.7"/>
  <text x="14" y="336" font-family="Sans Serif" font-size="9" fill="#cfe3c8">worth = 2 x 6 + repairs gone - hazards gone, divided by (copies in hand) squared,</text>
  <text x="14" y="350" font-family="Sans Serif" font-size="9" fill="#cfe3c8">or 0 when there are more repairs than hazards left. The lowest goes.</text>`);
const marker = svg(64, 96, '<rect x="2" y="2" width="60" height="92" rx="8" fill="none" stroke="#ffd166" stroke-width="3" stroke-dasharray="6 4"/>');
const { bytes } = await p.write(`${HERE}mille.sb3`, {
  stage: { builder: s, costumes: [p.costume('felt', backdrop, 240, 180)] },
  sprites: [
    { name: 'Computer', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Table', builder: b, visible: false, costumes: [
      p.costume('Gasoline', card('GASOLINE', '#2f6db3', PUMP), 29, 42), p.costume('Spare Tire', card('SPARE TIRE', '#3c8a4f', TIRE), 29, 42),
      p.costume('Repairs', card('REPAIRS', '#c8742c', WRENCH), 29, 42), p.costume('marker', marker, 32, 48),
      ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7)),
    ] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (mille/make-sb3.mjs)',
});
console.log(`mille.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Computer ${Object.keys(c.blocks).length}, Table ${Object.keys(b.blocks).length}`);
