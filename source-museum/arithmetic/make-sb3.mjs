// Builds arithmetic.sb3: BSD arithmetic(6) drills sums, and it notices what you get wrong. A wrong answer gives
// the numbers in that problem WRONGPENALTY (5) extra "raffle tickets", so they come up again more often; each
// time one of those tickets is drawn it is used up. getrandom() draws from 0 .. maxval - 1 plus all the tickets.
// Here: the times tables from 0 x 0 to 10 x 10.
//
//   node arithmetic/make-sb3.mjs        -> arithmetic/arithmetic.sb3 (+ arithmetic.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const RANGEMAX = 10, MAXVAL = RANGEMAX + 1, WRONGPENALTY = 5;
const BOARD_X = [-222, 20], COL_W = 19.6, BASE_Y = -62, TICKET_H = 7; // the bottom strip is left free for Scratch's answer box

const p = createProject();
p.globals('left', 'right', 'result', 'answer', 'side', 'maxval', 'value', 'got', 'i', 'right answers', 'wrong answers',
  'problems', 'asked', 'busy', 'feedback', 'x', 'y', 'n', 'k', 'text', 'tx', 'ty', 'j', 'chance', 'tickets', 'pause');
// arithmetic.c keeps one penalty list per operand; here one table holds both, with a column saying which side.
// Newest entries go in front, like p->next = penlist[op][operand]
p.lists('penalty side', 'penalty value', 'penalty tickets');
p.globals('left total', 'right total');
p.broadcasts('draw', 'drill');

// ---- Stage --------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('problems', 10), s.set('maxval', MAXVAL), s.set('pause', 0.4),
  s.clear('penalty side'), s.clear('penalty value'), s.clear('penalty tickets'), s.set('left total', 0), s.set('right total', 0),
  s.set('right answers', 0), s.set('wrong answers', 0), s.set('left', ''), s.set('feedback', 'press space for ten problems'),
  s.broadcastWait('draw'), s.set('busy', 0),
]);
s.script(s.whenKey('space'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('drill'), s.set('busy', 0)])]);

// ---- Teacher: problem(), penalise() and getrandom() ----------------------------------------------------------------
const t = p.target();
// My Block "penalise": WRONGPENALTY tickets for "value" on "side", in front of the table
t.script(t.define('penalise'), [
  t.insertAt('penalty side', 1, t.v('side')), t.insertAt('penalty value', 1, t.v('value')), t.insertAt('penalty tickets', 1, WRONGPENALTY),
  t.ifElse(t.eq(t.v('side'), 'left'), [t.change('left total', WRONGPENALTY)], [t.change('right total', WRONGPENALTY)]),
]);
// My Block "get random": a number from 0 .. maxval - 1, or one of the tickets "side" has collected
t.script(t.define('get random'), [
  t.ifElse(t.eq(t.v('side'), 'left'), [t.set('tickets', t.v('left total'))], [t.set('tickets', t.v('right total'))]),
  t.set('value', t.rand(0, t.sub(t.add(t.v('maxval'), t.v('tickets')), 1))),
  t.ifElse(t.lt(t.v('value'), t.v('maxval')), [t.set('got', t.v('value'))], [
    // a ticket: walk this side's entries until the ticket number falls inside one entry's tickets
    t.change('value', t.sub(0, t.v('maxval'))), t.set('i', 0), t.set('got', -1),
    t.repeatUntil(t.gt(t.v('got'), -1), [
      t.change('i', 1),
      t.if(t.eq(t.item('penalty side', t.v('i')), t.v('side')), [
        t.ifElse(t.gt(t.item('penalty tickets', t.v('i')), t.v('value')), [t.set('got', t.item('penalty value', t.v('i')))],
          [t.change('value', t.sub(0, t.item('penalty tickets', t.v('i'))))]),
      ]),
    ]),
    // use the ticket up; an entry with no tickets left is removed
    t.ifElse(t.eq(t.v('side'), 'left'), [t.change('left total', -1)], [t.change('right total', -1)]),
    t.replace('penalty tickets', t.v('i'), t.sub(t.item('penalty tickets', t.v('i')), 1)),
    t.if(t.not(t.gt(t.item('penalty tickets', t.v('i')), 0)), [t.deleteAt('penalty side', t.v('i')), t.deleteAt('penalty value', t.v('i')), t.deleteAt('penalty tickets', t.v('i'))]),
  ]),
]);
t.script(t.whenReceive('drill'), [
  t.set('asked', 0),
  t.repeat(t.v('problems'), [
    // problem(): the right operand first, then the left, as in arithmetic.c
    t.set('side', 'right'), t.call('get random'), t.set('right', t.v('got')),
    t.set('side', 'left'), t.call('get random'), t.set('left', t.v('got')),
    t.set('result', t.mul(t.v('left'), t.v('right'))), t.change('asked', 1),
    t.set('feedback', ''), t.broadcastWait('draw'),
    t.set('answer', ''),
    t.repeatUntil(t.eq(t.v('answer'), t.v('result')), [
      t.ask(t.join(t.join(t.v('left'), ' x '), t.join(t.v('right'), ' ='))), t.set('answer', t.answer()),
      t.ifElse(t.eq(t.v('answer'), t.v('result')), [t.change('right answers', 1), t.set('feedback', 'Right!')], [
        // wrong: penalise the right operand and the left operand, and ask again
        t.change('wrong answers', 1), t.set('feedback', 'What?'),
        t.set('side', 'right'), t.set('value', t.v('right')), t.call('penalise'),
        t.set('side', 'left'), t.set('value', t.v('left')), t.call('penalise'),
      ]),
      t.broadcastWait('draw'),
    ]),
    t.wait(t.v('pause')),
  ]),
  t.set('feedback', 'done! space for ten more'), t.broadcastWait('draw'),
]);

// ---- Board: the chalkboard and the two raffle boards ---------------------------------------------------------------
const b = p.target({ 'col': 0, 'count': 0, 'sum': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', b.mul(9, b.div(b.block('looks_size'), 100))),
  ]),
]);
// tickets for one number on one side: 1 plain ticket plus its penalty tickets
const boardFor = (side, x0) => [
  b.set('col', 0),
  b.repeat(MAXVAL, [
    b.set('count', 0), b.set('k', 0),
    b.repeat(b.len('penalty value'), [b.change('k', 1), b.if(b.and(b.eq(b.item('penalty side', b.v('k')), side), b.eq(b.item('penalty value', b.v('k')), b.v('col'))), [b.change('count', b.item('penalty tickets', b.v('k')))])]),
    b.set('x', b.add(x0, b.mul(b.v('col'), COL_W))),
    b.costume('ticket'), b.gotoXY(b.v('x'), BASE_Y), b.stamp(),
    b.costume('gold ticket'), b.set('k', 0),
    b.repeat(b.v('count'), [b.change('k', 1), b.gotoXY(b.v('x'), b.add(BASE_Y, b.mul(b.v('k'), TICKET_H))), b.stamp()]),
    b.setSize(80), b.set('text', b.v('col')), b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.lengthOf(b.v('text')), 1), 3.6))), b.set('ty', BASE_Y - 14), b.call('stamp text'), b.setSize(100),
    b.change('col', 1),
  ]),
];
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.setSize(100),
  b.if(b.not(b.eq(b.v('left'), '')), [
    b.setSize(250), b.set('text', b.join(b.join(b.v('left'), ' x '), b.join(b.v('right'), ' = ?'))),
    b.set('tx', b.sub(0, b.mul(b.lengthOf(b.v('text')), 11.25))), b.set('ty', 142), b.call('stamp text'),
  ]),
  b.setSize(140), b.set('text', b.v('feedback')), b.set('tx', b.sub(0, b.mul(b.lengthOf(b.v('text')), 6.3))), b.set('ty', 106), b.call('stamp text'),
  b.setSize(100), b.set('text', b.join(b.join('right ', b.v('right answers')), b.join('   wrong ', b.v('wrong answers')))), b.set('tx', -96), b.set('ty', 84), b.call('stamp text'),
  b.setSize(100),
  ...boardFor('left', BOARD_X[0]),
  ...boardFor('right', BOARD_X[1]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789=?!'];
const glyph = (ch) => svg(10, 16, `<text x="5" y="12" text-anchor="middle" font-family="Handwriting" font-size="13" fill="#f4f1e8">${ch}</text>`);
const ticket = (fill, edge) => svg(17, 8, `<path d="M1 1 L16 1 L16 3 Q14.5 4 16 5 L16 7 L1 7 L1 5 Q2.5 4 1 3 Z" fill="${fill}" stroke="${edge}" stroke-width="0.8"/>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3d4f45"/><stop offset="1" stop-color="#2a362f"/></linearGradient></defs>
  <rect width="480" height="360" fill="#6b4a2e"/>
  <rect x="10" y="6" width="460" height="104" rx="6" fill="#2b4a3b" stroke="#8a6238" stroke-width="6"/>
  <path d="M30 40 q 80 -10 160 4 M260 120 q 90 8 180 -6" stroke="#ffffff" stroke-width="1" opacity="0.05" fill="none"/>
  <rect x="10" y="118" width="460" height="152" rx="8" fill="url(#wall)"/><rect x="0" y="276" width="480" height="84" fill="#5a3d24"/><path d="M0 280 q 120 -6 240 2 q 120 6 240 -2" stroke="#4a3120" stroke-width="2" fill="none"/>
  <text x="20" y="134" font-family="Sans Serif" font-size="9" fill="#cfe0d4" letter-spacing="1.5">TICKETS FOR THE LEFT NUMBER</text>
  <text x="262" y="134" font-family="Sans Serif" font-size="9" fill="#cfe0d4" letter-spacing="1.5">TICKETS FOR THE RIGHT NUMBER</text>
  <line x1="240" y1="124" x2="240" y2="264" stroke="#52665a"/>
  <line x1="14" y1="249" x2="236" y2="249" stroke="#52665a"/><line x1="244" y1="249" x2="466" y2="249" stroke="#52665a"/>
  <rect x="180" y="104" width="120" height="8" rx="2" fill="#a57b4a"/>`);
const { bytes } = await p.write(`${HERE}arithmetic.sb3`, {
  stage: { builder: s, costumes: [p.costume('classroom', backdrop, 240, 180)] },
  sprites: [
    { name: 'Teacher', builder: t, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [p.costume('ticket', ticket('#f4f1e8', '#9aa79f'), 8.5, 4), p.costume('gold ticket', ticket('#ffd166', '#b8860b'), 8.5, 4), ...CH.map((c) => p.costume('g' + c, glyph(c), 5, 8))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (arithmetic/make-sb3.mjs)',
});
console.log(`arithmetic.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Teacher ${Object.keys(t.blocks).length}, Board ${Object.keys(b.blocks).length}`);
