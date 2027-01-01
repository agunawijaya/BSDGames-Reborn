// Builds hangman.sb3: how BSD hangman(6) picks its secret word. getword() jumps to a random byte of the
// dictionary file, throws away the rest of the line it landed in, and takes the NEXT line. Fast, with no need
// to count the words, but unfair: a word's chance is the length of the word BEFORE it, and the first word
// can never be picked. Words shorter than MINLEN (6) or with capitals are thrown back.
//
//   node hangman/make-sb3.mjs        -> hangman/hangman.sb3 (+ hangman.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const DICT = ['aardvark', 'cat', 'extraordinarily', 'kangaroo', 'ox', 'elephant', 'Paris', 'mystery',
  'internationalization', 'zebra', 'butterfly', 'owl', 'giraffe', 'moon'];
const MINLEN = 6, ROW_Y0 = 132, ROW_H = 19, WORD_X = -226, GW = 7, ZONE_X = -74, BYTE_W = 6.4, TALLY_X = 80, TALLY_W = 100;

const p = createProject();
p.globals('size', 'pos', 'line', 'pick', 'tries', 'picks', 'word', 'reason', 'busy', 'k', 'j', 'x', 'y', 'text', 'tx', 'ty',
  'ok', 'most', 'fast', 'share');
p.lists('words', 'starts', 'counts');
p.broadcasts('setup', 'draw', 'pick one', 'dart');
p.listValues('words', DICT);

// ---- Stage --------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('fast', 0), s.broadcastWait('setup'), s.broadcastWait('draw'), s.set('busy', 0)]);
s.script(s.whenKey('space'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.set('fast', 0), s.broadcastWait('pick one'), s.broadcastWait('draw'), s.set('busy', 0)])]);
s.script(s.whenKey('m'), [
  s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.set('fast', 1), s.repeat(1000, [s.broadcastWait('pick one')]), s.set('fast', 0), s.broadcastWait('draw'), s.set('busy', 0)]),
]);
s.script(s.whenKey('r'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('setup'), s.broadcastWait('draw'), s.set('busy', 0)])]);

// ---- Picker: getword() ----------------------------------------------------------------------------------------
const g = p.target();
g.script(g.whenReceive('setup'), [
  // the "file": every word followed by a newline; starts[i] is the byte where line i begins
  g.clear('starts'), g.clear('counts'), g.set('size', 0), g.set('k', 0),
  g.repeat(g.len('words'), [g.change('k', 1), g.addTo('starts', g.v('size')), g.change('size', g.add(g.lengthOf(g.item('words', g.v('k'))), 1)), g.addTo('counts', 0)]),
  g.set('picks', 0), g.set('word', ''), g.set('reason', ''), g.set('line', 0), g.set('pos', -1),
]);
// My Block "all small letters?": costume names are case sensitive and this sprite has only a..z
g.script(g.define('all small letters?'), [
  g.set('ok', 1), g.set('j', 0),
  g.repeat(g.lengthOf(g.v('word')), [
    g.change('j', 1), g.costume('none'), g.costumeNumber(g.letterOf(g.v('j'), g.v('word'))),
    g.if(g.eq(g.block('looks_costumenumbername', { fields: { NUMBER_NAME: ['name', null] } }), 'none'), [g.set('ok', 0)]),
  ]),
]);
g.script(g.whenReceive('pick one'), [
  g.set('tries', 0), g.set('pick', 0),
  g.repeatUntil(g.gt(g.v('pick'), 0), [
    g.change('tries', 1),
    // pos = rand() / (RAND_MAX + 1.0) * Dict_size: any byte of the file
    g.set('pos', g.rand(0, g.sub(g.v('size'), 1))),
    // fseek(pos); fgets(): finish the line we landed in
    g.set('line', 1),
    g.repeatUntil(g.or(g.eq(g.v('line'), g.len('words')), g.gt(g.item('starts', g.add(g.v('line'), 1)), g.v('pos'))), [g.change('line', 1)]),
    g.ifElse(g.eq(g.v('line'), g.len('words')), [g.set('reason', 'fell off the end')], [
      // fgets() again: the next whole line is the candidate
      g.set('word', g.item('words', g.add(g.v('line'), 1))),
      g.ifElse(g.lt(g.lengthOf(g.v('word')), MINLEN), [g.set('reason', 'too short')], [
        g.call('all small letters?'),
        g.ifElse(g.eq(g.v('ok'), 0), [g.set('reason', 'has a capital')], [g.set('pick', g.add(g.v('line'), 1)), g.set('reason', '')]),
      ]),
    ]),
    g.if(g.eq(g.v('fast'), 0), [g.broadcastWait('dart'), g.broadcastWait('draw'), g.wait(0.5)]),
  ]),
  g.replace('counts', g.v('pick'), g.add(g.item('counts', g.v('pick')), 1)), g.change('picks', 1),
]);

// ---- Dart: lands on the byte ------------------------------------------------------------------------------------
const d = p.target();
d.script(d.whenFlag(), [d.hide()]);
d.script(d.whenReceive('dart'), [
  d.show(), d.front(),
  d.set('x', d.add(ZONE_X, d.mul(d.sub(d.v('pos'), d.item('starts', d.v('line'))), BYTE_W))),
  d.set('y', d.sub(ROW_Y0, d.mul(d.sub(d.v('line'), 1), ROW_H))),
  d.gotoXY(d.add(d.v('x'), 40), d.add(d.v('y'), 60)),
  d.block('motion_glidesecstoxy', { inputs: { SECS: d.num(0.35), X: d.num(d.v('x')), Y: d.num(d.v('y')) } }),
]);

// ---- Board: the file, the landing zones and the tally ----------------------------------------------------------
const b = p.target();
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', GW),
  ]),
]);
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(),
  b.set('most', 1), b.set('k', 0), b.repeat(b.len('counts'), [b.change('k', 1), b.if(b.gt(b.item('counts', b.v('k')), b.v('most')), [b.set('most', b.item('counts', b.v('k')))])]),
  b.set('k', 0),
  b.repeat(b.len('words'), [
    b.change('k', 1), b.set('y', b.sub(ROW_Y0, b.mul(b.sub(b.v('k'), 1), ROW_H))),
    // this line's landing zone: its bytes plus the newline. Landing here picks the NEXT word
    b.penSize(10), b.ifElse(b.eq(b.v('k'), b.v('line')), [b.penColor('#e0a100')], [b.penColor('#4d6a96')]),
    b.penUp(), b.gotoXY(b.add(ZONE_X, 3), b.v('y')), b.penDown(),
    b.gotoXY(b.add(ZONE_X, b.mul(b.lengthOf(b.item('words', b.v('k'))), BYTE_W)), b.v('y')), b.penUp(),
    b.penSize(3), b.penColor('#c7d2e6'), b.gotoXY(b.add(ZONE_X, b.mul(b.add(b.lengthOf(b.item('words', b.v('k'))), 0.6), BYTE_W)), b.v('y')), b.penDown(), b.penUp(),
    // the word itself, gold if it was just picked
    b.set('text', b.item('words', b.v('k'))), b.set('tx', WORD_X), b.set('ty', b.v('y')),
    b.ifElse(b.eq(b.v('k'), b.v('pick')), [b.costume('picked'), b.gotoXY(-158, b.v('y')), b.stamp()], []),
    b.call('stamp text'),
    // the tally: how often this word has been picked
    b.if(b.gt(b.item('counts', b.v('k')), 0), [
      b.penSize(10), b.penColor('#6cc08b'), b.gotoXY(TALLY_X + 3, b.v('y')), b.penDown(),
      b.gotoXY(b.add(TALLY_X + 3, b.mul(TALLY_W, b.div(b.item('counts', b.v('k')), b.v('most')))), b.v('y')), b.penUp(),
    ]),
    b.if(b.gt(b.v('picks'), 0), [
      b.set('share', b.round(b.div(b.mul(100, b.item('counts', b.v('k'))), b.v('picks')))),
      b.set('text', b.join(b.v('share'), '%')), b.set('tx', 200), b.set('ty', b.v('y')), b.call('stamp text'),
    ]),
  ]),
  // what happened to the last throw
  b.ifElse(b.eq(b.v('reason'), ''), [b.set('text', b.join('picked: ', b.v('word')))], [b.set('text', b.join(b.join(b.v('word'), ': '), b.join(b.v('reason'), ', throw again')))]),
  b.if(b.eq(b.v('pos'), -1), [b.set('text', 'space: pick a word   m: 1000 picks   r: reset')]),
  b.set('tx', -200), b.set('ty', -150), b.call('stamp text'),
  b.set('text', b.join(b.v('picks'), ' picks')), b.set('tx', 150), b.set('ty', -150), b.call('stamp text'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789%:,.'];
const glyph = (ch) => svg(9, 16, `<text x="4.5" y="11" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#e8eef8">${ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#20283a"/><stop offset="1" stop-color="#121826"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <text x="14" y="24" font-family="Sans Serif" font-size="8" fill="#8ea3c7" letter-spacing="1">THE DICTIONARY FILE</text>
  <text x="166" y="24" font-family="Sans Serif" font-size="8" fill="#8ea3c7" letter-spacing="1">LAND HERE → NEXT WORD</text>
  <text x="320" y="24" font-family="Sans Serif" font-size="8" fill="#8ea3c7" letter-spacing="1">HOW OFTEN PICKED</text>
  ${Array.from({ length: 14 }, (_, k) => `<rect x="8" y="${38 + k * 19}" width="464" height="17" rx="3" fill="${k % 2 ? '#1a2133' : '#1e273b'}"/>`).join('')}
  <line x1="160" y1="34" x2="160" y2="306" stroke="#2f3b55"/><line x1="314" y1="34" x2="314" y2="306" stroke="#2f3b55"/>
  <rect x="8" y="316" width="464" height="36" rx="6" fill="#0d121d" stroke="#2f3b55"/>`);
const dartArt = svg(44, 64, `
  <line x1="4" y1="60" x2="36" y2="8" stroke="#8b5a2b" stroke-width="3" stroke-linecap="round"/>
  <path d="M36 8 L30 4 L40 0 L42 12 L36 8 Z" fill="#d1495b"/>
  <path d="M2 64 L8 50 L12 60 Z" fill="#c0c6d0"/>`);
const picked = svg(150, 17, '<rect x="1" y="1" width="148" height="15" rx="3" fill="#e0a100" opacity="0.35" stroke="#e0a100"/>');
const { bytes } = await p.write(`${HERE}hangman.sb3`, {
  stage: { builder: s, costumes: [p.costume('file room', backdrop, 240, 180)] },
  sprites: [
    { name: 'Dart', builder: d, visible: false, costumes: [p.costume('dart', dartArt, 3, 62)] },
    { name: 'Picker', builder: g, visible: false, costumes: [p.costume('none', svg(2, 2, ''), 1, 1), ...[...'abcdefghijklmnopqrstuvwxyz'].map((c) => p.costume(c, svg(2, 2, ''), 1, 1))] },
    { name: 'Board', builder: b, visible: false, costumes: [p.costume('picked', picked, 75, 8.5), ...CH.map((c) => p.costume('g' + c, glyph(c), 4.5, 7.5))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (hangman/make-sb3.mjs)',
});
console.log(`hangman.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Picker ${Object.keys(g.blocks).length}, Board ${Object.keys(b.blocks).length}`);
