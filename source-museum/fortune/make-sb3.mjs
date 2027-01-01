// Builds fortune.sb3: how BSD fortune(6) picks a saying fairly and fast. strfile(8) reads the fortune file once
// and writes an index: the byte where every fortune starts. fortune then picks a number, reads two entries of
// the index, and jumps straight to the text. The file here is one string with ¶ for each end of line, so
// "letter (offset) of file" really is a jump, like fseek().
//
//   node fortune/make-sb3.mjs        -> fortune/fortune.sb3 (+ fortune.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const FORTUNES = [
  'A program is a letter to a machine.', 'Every loop must end, or be a game.', 'Comments are notes to future you.',
  'The bug is in the line you trust.', 'Small steps, frequent saves.', 'An index turns a search into a jump.',
  'Random is fair only if you count.', 'Old code still has stories to tell.', 'Test the table, not just the code.',
  'Print it out and read it again.',
];
export const FILE = FORTUNES.map((f) => `${f}¶%¶`).join(''); // each fortune, then a line holding only %
const FILE_X = -224, FILE_Y = 143, LINE_H = 13.4, GW = 6, INDEX_X = 20, INDEX_Y = 146, INDEX_H = 16;

const p = createProject();
p.globals('file', 'pos', 'line start', 'k', 'c', 'n', 'pick', 'from', 'to', 'fortune', 'picks', 'busy', 'fast', 'x', 'y',
  'text', 'tx', 'ty', 'j', 'row', 'most', 'glyph', 'show', 'cut', 'best');
p.lists('offsets', 'counts');
p.broadcasts('strfile', 'fortune', 'draw', 'point');

// ---- Stage ------------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('fast', 0), s.set('file', FILE), s.set('fortune', ''), s.set('pick', 0), s.set('picks', 0),
  s.clear('offsets'), s.clear('counts'), s.broadcastWait('draw'), s.broadcastWait('strfile'), s.set('busy', 0),
]);
s.script(s.whenKey('space'), [s.if(s.and(s.eq(s.v('busy'), 0), s.gt(s.len('offsets'), 1)), [s.set('busy', 1), s.set('fast', 0), s.broadcastWait('fortune'), s.set('busy', 0)])]);
s.script(s.whenKey('m'), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.gt(s.len('offsets'), 1)), [s.set('busy', 1), s.set('fast', 1), s.repeat(1000, [s.broadcastWait('fortune')]), s.set('fast', 0), s.broadcastWait('draw'), s.set('busy', 0)]),
]);
s.script(s.whenKey('s'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.set('fast', 0), s.broadcastWait('strfile'), s.set('busy', 0)])]);

// ---- Librarian: strfile and fortune ----------------------------------------------------------------------------
const l = p.target();
// strfile: read the file line by line; after every line that is just the delimiter, note where the next fortune begins
l.script(l.whenReceive('strfile'), [
  l.clear('offsets'), l.clear('counts'), l.set('picks', 0), l.set('pick', 0), l.set('fortune', ''),
  l.addTo('offsets', 0), l.set('line start', 0), l.set('pos', 0),
  l.repeat(l.lengthOf(l.v('file')), [
    l.change('pos', 1),
    l.if(l.eq(l.letterOf(l.v('pos'), l.v('file')), '¶'), [
      l.if(l.and(l.eq(l.sub(l.v('pos'), l.v('line start')), 2), l.eq(l.letterOf(l.sub(l.v('pos'), 1), l.v('file')), '%')), [
        l.addTo('offsets', l.v('pos')), l.addTo('counts', 0), // add_offset(outf, ftell(inf))
        l.broadcastWait('draw'), l.wait(0.25),
      ]),
      l.set('line start', l.v('pos')),
    ]),
  ]),
  l.broadcastWait('draw'),
]);
// fortune: pos = random() % str_numstr, then ++pos (get_pos); read Seekpts[pos] and Seekpts[pos + 1]; jump
l.script(l.whenReceive('fortune'), [
  l.set('n', l.sub(l.len('offsets'), 1)),
  l.set('pick', l.mod(l.add(l.rand(0, l.sub(l.v('n'), 1)), 1), l.v('n'))),
  l.set('from', l.item('offsets', l.add(l.v('pick'), 1))), l.set('to', l.item('offsets', l.add(l.v('pick'), 2))),
  // the text runs from "from" up to the "¶%¶" that ends it
  l.set('fortune', ''), l.set('pos', l.v('from')),
  l.repeat(l.sub(l.sub(l.v('to'), l.v('from')), 3), [l.change('pos', 1), l.set('fortune', l.join(l.v('fortune'), l.letterOf(l.v('pos'), l.v('file'))))]),
  l.replace('counts', l.add(l.v('pick'), 1), l.add(l.item('counts', l.add(l.v('pick'), 1)), 1)), l.change('picks', 1),
  l.if(l.eq(l.v('fast'), 0), [l.broadcastWait('draw')]),
]);

// ---- Board: the file, the index, the slip ----------------------------------------------------------------------
// the Board keeps its own reading position: sharing 'pos' with strfile would move strfile's place in the file
const b = p.target({ 'read at': 0, 'line began': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1), b.set('glyph', b.letterOf(b.v('j'), b.v('text'))),
    b.if(b.not(b.eq(b.v('glyph'), ' ')), [b.costumeNumber(b.join('g', b.v('glyph'))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', b.mul(GW, b.div(b.block('looks_size'), 100))),
  ]),
]);
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.setSize(100),
  // the file, line by line; the fortune just picked is highlighted
  b.set('row', 0), b.set('read at', 0), b.set('line began', 0),
  b.repeat(b.lengthOf(b.v('file')), [
    b.change('read at', 1),
    b.if(b.eq(b.letterOf(b.v('read at'), b.v('file')), '¶'), [
      b.set('y', b.sub(FILE_Y, b.mul(b.v('row'), LINE_H))),
      b.if(b.and(b.gt(b.v('picks'), 0), b.and(b.eq(b.v('line began'), b.item('offsets', b.add(b.v('pick'), 1))), b.gt(b.len('offsets'), 1))), [
        b.costume('highlight'), b.gotoXY(-118, b.v('y')), b.stamp(),
      ]),
      b.set('text', ''), b.set('k', b.v('line began')),
      b.repeat(b.sub(b.v('read at'), b.v('line began')), [b.change('k', 1), b.set('text', b.join(b.v('text'), b.letterOf(b.v('k'), b.v('file'))))]),
      b.set('tx', FILE_X), b.set('ty', b.v('y')), b.call('stamp text'),
      b.set('line began', b.v('read at')), b.change('row', 1),
    ]),
  ]),
  // the index strfile wrote: entry number and byte offset, with how often each fortune came up
  b.set('most', 1), b.set('k', 0), b.repeat(b.len('counts'), [b.change('k', 1), b.if(b.gt(b.item('counts', b.v('k')), b.v('most')), [b.set('most', b.item('counts', b.v('k')))])]),
  b.set('k', 0),
  b.repeat(b.len('offsets'), [
    b.change('k', 1), b.set('y', b.sub(INDEX_Y, b.mul(b.sub(b.v('k'), 1), INDEX_H))),
    b.if(b.eq(b.sub(b.v('k'), 1), b.v('pick')), [b.if(b.gt(b.v('picks'), 0), [b.costume('card lit'), b.gotoXY(INDEX_X + 44, b.v('y')), b.stamp()])]),
    b.set('text', b.join(b.join(b.sub(b.v('k'), 1), ': byte '), b.item('offsets', b.v('k')))), b.set('tx', INDEX_X), b.set('ty', b.v('y')), b.call('stamp text'),
    b.if(b.and(b.lt(b.v('k'), b.len('offsets')), b.gt(b.item('counts', b.v('k')), 0)), [
      b.penSize(8), b.penColor('#6cc08b'), b.penUp(), b.gotoXY(INDEX_X + 112, b.v('y')), b.penDown(),
      b.gotoXY(b.add(INDEX_X + 112, b.mul(84, b.div(b.item('counts', b.v('k')), b.v('most')))), b.v('y')), b.penUp(),
    ]),
  ]),
  // the slip
  b.if(b.not(b.eq(b.v('fortune'), '')), [
    // two lines, cut at the space nearest the middle, each centred on the slip
    b.set('cut', 0), b.set('best', 99), b.set('k', 0),
    b.repeat(b.lengthOf(b.v('fortune')), [
      b.change('k', 1),
      b.if(b.and(b.eq(b.letterOf(b.v('k'), b.v('fortune')), ' '), b.lt(b.mathop('abs', b.sub(b.v('k'), b.div(b.lengthOf(b.v('fortune')), 2))), b.v('best'))), [
        b.set('cut', b.v('k')), b.set('best', b.mathop('abs', b.sub(b.v('k'), b.div(b.lengthOf(b.v('fortune')), 2)))),
      ]),
    ]),
    b.setSize(125), b.block('looks_seteffectto', { inputs: { VALUE: b.num(-88) }, fields: { EFFECT: ['BRIGHTNESS', null] } }), // dark ink on the paper slip
    b.set('text', ''), b.set('k', 0), b.repeat(b.sub(b.v('cut'), 1), [b.change('k', 1), b.set('text', b.join(b.v('text'), b.letterOf(b.v('k'), b.v('fortune'))))]),
    b.set('tx', b.sub(122, b.mul(b.lengthOf(b.v('text')), 3.75))), b.set('ty', -122), b.call('stamp text'),
    b.set('text', ''), b.set('k', b.v('cut')), b.repeat(b.sub(b.lengthOf(b.v('fortune')), b.v('cut')), [b.change('k', 1), b.set('text', b.join(b.v('text'), b.letterOf(b.v('k'), b.v('fortune'))))]),
    b.set('tx', b.sub(122, b.mul(b.lengthOf(b.v('text')), 3.75))), b.set('ty', -139), b.call('stamp text'),
    b.setSize(100), b.clearEffects(),
  ]),
  b.set('text', b.join(b.v('picks'), ' picks')), b.set('tx', 24), b.set('ty', -50), b.call('stamp text'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:%¶\''];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10" text-anchor="middle" font-family="Sans Serif" font-size="9" fill="${ch === '¶' ? '#8ea3c7' : ch === '%' ? '#d1495b' : '#e8eef8'}">${ch === "'" ? '&#39;' : ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b2238"/><stop offset="1" stop-color="#171223"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <rect x="8" y="8" width="236" height="300" rx="6" fill="#120e1c" stroke="#3b2f52"/>
  <text x="16" y="22" font-family="Sans Serif" font-size="8" fill="#a58fc9" letter-spacing="1">THE FORTUNE FILE (¶ = END OF LINE)</text>
  <rect x="252" y="8" width="220" height="200" rx="6" fill="#3a2a1a" stroke="#6b4f2e"/>
  <text x="260" y="22" font-family="Sans Serif" font-size="8" fill="#e6c58a" letter-spacing="1">THE INDEX strfile WROTE</text>
  <rect x="252" y="216" width="220" height="136" rx="6" fill="#120e1c" stroke="#3b2f52"/>
  <path d="M8 316 L244 316 L244 352 L8 352 Z" fill="#120e1c" stroke="#3b2f52"/>
  <text x="16" y="338" font-family="Sans Serif" font-size="9" fill="#a58fc9">s: run strfile · space: a fortune · m: 1000 fortunes</text>
  <path d="M262 294 Q 362 276 462 294 L 456 334 Q 362 318 268 334 Z" fill="#fbf3dc" stroke="#d8c8a0"/>`);
const highlight = svg(232, 14, '<rect x="1" y="1" width="230" height="12" rx="3" fill="#e0a100" opacity="0.35" stroke="#e0a100"/>');
const cardLit = svg(100, 15, '<rect x="1" y="1" width="98" height="13" rx="3" fill="#e0a100" opacity="0.4" stroke="#e0a100"/>');
const { bytes } = await p.write(`${HERE}fortune.sb3`, {
  stage: { builder: s, costumes: [p.costume('study', backdrop, 240, 180)] },
  sprites: [
    { name: 'Librarian', builder: l, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [p.costume('highlight', highlight, 116, 7), p.costume('card lit', cardLit, 50, 7.5), ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (fortune/make-sb3.mjs)',
});
console.log(`fortune.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Librarian ${Object.keys(l.blocks).length}, Board ${Object.keys(b.blocks).length}`);
