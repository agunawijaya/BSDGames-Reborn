// Builds boggle.sb3: how BSD boggle(6) checks that a word can be traced on the 4 x 4 board. checkword() is
// recursive: try each square holding the next letter that touches the last one and is not used yet; if the rest
// of the word fails from there, un-use it and try the next (backtracking). Scratch's My Blocks here have no
// inputs, so the project keeps the recursion's stack itself: a list of squares and a list of "where to try next".
//
//   node boggle/make-sb3.mjs        -> boggle/boggle.sb3 (+ boggle.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const CUBES = ['ednosw', 'aaciot', 'acelrs', 'ehinps', 'eefhiy', 'elpstu', 'acdemp', 'gilruw',
  'egkluy', 'ahmors', 'abilty', 'adenvz', 'bfiorx', 'dknotu', 'abjmoq', 'egintv'];
export const START_BOARD = 'startatendslqeho', START_WORD = 'taste';
const TILE = 58, BX = -214, BY = 116, STACK_X = 46, STACK_Y = 96, STACK_H = 22;

const p = createProject();
p.globals('word', 'depth', 's', 'ok', 'tries', 'backs', 'found', 'status', 'busy', 'slow', 'dead', 'k', 'i', 'a', 'b', 'x', 'y', 'text', 'tx', 'ty', 'j', 'tmp', 'q');
p.lists('board', 'letters', 'path', 'from', 'cubes');
p.listValues('cubes', CUBES);
p.broadcasts('check', 'draw');

// ---- Stage --------------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('slow', 1), s.clear('board'), ...[...START_BOARD].map((c) => s.addTo('board', c)),
  s.set('word', START_WORD), s.broadcastWait('check'), s.set('busy', 0),
]);
s.script(s.whenKey('t'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.ask('A word to find on the board'), s.set('word', s.answer()), s.broadcastWait('check'), s.set('busy', 0)])]);
s.script(s.whenKey('r'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1),
    // bog.c: shake the cubes (100 swaps of two different cubes), then each shows a random face
    s.set('i', 0),
    s.repeatUntil(s.eq(s.v('i'), 100), [
      s.set('a', s.rand(1, 16)), s.set('b', s.rand(1, 16)),
      s.if(s.not(s.eq(s.v('a'), s.v('b'))), [s.set('tmp', s.item('cubes', s.v('a'))), s.replace('cubes', s.v('a'), s.item('cubes', s.v('b'))), s.replace('cubes', s.v('b'), s.v('tmp')), s.change('i', 1)]),
    ]),
    s.clear('board'), s.set('i', 0), s.repeat(16, [s.change('i', 1), s.addTo('board', s.letterOf(s.rand(1, 6), s.item('cubes', s.v('i'))))]),
    s.set('word', ''), s.clear('path'), s.set('status', 't: type a word to look for'), s.broadcastWait('draw'), s.set('busy', 0),
  ]),
]);

// ---- Finder: checkword(), with its own stack -----------------------------------------------------------------------
const f = p.target();
// "touches": squares a and b (1..16) are different and at most one row and one column apart
const touches = () => f.and(f.not(f.eq(f.v('a'), f.v('b'))), f.and(
  f.lt(f.mathop('abs', f.sub(f.mathop('floor', f.div(f.sub(f.v('a'), 1), 4)), f.mathop('floor', f.div(f.sub(f.v('b'), 1), 4)))), 2),
  f.lt(f.mathop('abs', f.sub(f.mod(f.sub(f.v('a'), 1), 4), f.mod(f.sub(f.v('b'), 1), 4))), 2)));
const step = () => [f.if(f.eq(f.v('slow'), 1), [f.broadcastWait('draw'), f.wait(0.22)])];
f.script(f.whenReceive('check'), [
  // the word as board symbols: "qu" is one cube face, a q without a u can never be found
  f.clear('letters'), f.set('i', 0), f.set('q', 0),
  f.repeat(f.lengthOf(f.v('word')), [
    f.change('i', 1),
    f.ifElse(f.eq(f.v('q'), 1), [f.set('q', 0), f.if(f.not(f.eq(f.letterOf(f.v('i'), f.v('word')), 'u')), [f.addTo('letters', '!')])], [
      f.addTo('letters', f.letterOf(f.v('i'), f.v('word'))), f.if(f.eq(f.letterOf(f.v('i'), f.v('word')), 'q'), [f.set('q', 1)]),
    ]),
  ]),
  f.if(f.eq(f.v('q'), 1), [f.addTo('letters', '!')]),
  f.clear('path'), f.clear('from'), f.addTo('from', 1), f.set('depth', 1),
  f.set('tries', 0), f.set('backs', 0), f.set('found', 0), f.set('dead', 0), f.set('status', 'looking...'),
  f.if(f.eq(f.len('letters'), 0), [f.set('depth', 0)]),
  f.repeatUntil(f.or(f.eq(f.v('found'), 1), f.eq(f.v('depth'), 0)), [
    // find the next square, from "from[depth]" on, that holds the letter, touches the last square and is free
    f.set('s', f.item('from', f.v('depth'))), f.set('ok', 0),
    f.repeatUntil(f.or(f.gt(f.v('ok'), 0), f.gt(f.v('s'), 16)), [
      f.change('tries', 1),
      f.if(f.and(f.eq(f.item('board', f.v('s')), f.item('letters', f.v('depth'))), f.not(f.listContains('path', f.v('s')))), [
        f.ifElse(f.eq(f.v('depth'), 1), [f.set('ok', f.v('s'))], [f.set('a', f.item('path', f.sub(f.v('depth'), 1))), f.set('b', f.v('s')), f.if(touches(), [f.set('ok', f.v('s'))])]),
      ]),
      f.change('s', 1),
    ]),
    f.ifElse(f.eq(f.v('ok'), 0), [
      // nothing left to try at this depth: back up one letter (usedbits &= ~used)
      f.change('backs', 1), f.set('dead', f.item('path', f.sub(f.v('depth'), 1))),
      f.deleteAt('from', f.v('depth')), f.change('depth', -1),
      f.if(f.gt(f.v('depth'), 0), [f.deleteAt('path', f.v('depth'))]),
      ...step(), f.set('dead', 0),
    ], [
      // use this square (usedbits |= used) and go on to the next letter
      f.addTo('path', f.v('ok')), f.replace('from', f.v('depth'), f.add(f.v('ok'), 1)),
      f.ifElse(f.eq(f.v('depth'), f.len('letters')), [f.set('found', 1)], [f.change('depth', 1), f.addTo('from', 1)]),
      ...step(),
    ]),
  ]),
  // one backtrack too many is counted when the search gives up at depth 0; it is still a step back
  f.ifElse(f.eq(f.v('found'), 1), [f.set('status', f.join(f.v('word'), ' is on the board'))], [f.set('status', f.join(f.v('word'), ' is not on the board'))]),
  f.broadcastWait('draw'),
]);

// ---- Board: tiles, the path, the stack ------------------------------------------------------------------------------
const d = p.target({ 'n': 0, 'sq': 0 });
d.script(d.define('stamp text'), [
  d.set('j', 0),
  d.repeat(d.lengthOf(d.v('text')), [
    d.change('j', 1),
    d.if(d.not(d.eq(d.letterOf(d.v('j'), d.v('text')), ' ')), [d.costumeNumber(d.join('g', d.letterOf(d.v('j'), d.v('text')))), d.gotoXY(d.v('tx'), d.v('ty')), d.stamp()]),
    d.change('tx', d.mul(8, d.div(d.block('looks_size'), 100))),
  ]),
]);
const sqX = (v) => d.add(BX + TILE / 2, d.mul(d.mod(d.sub(v, 1), 4), TILE));
const sqY = (v) => d.sub(BY - TILE / 2, d.mul(d.mathop('floor', d.div(d.sub(v, 1), 4)), TILE));
d.script(d.whenFlag(), [d.hide()]);
// drawing is a My Block run without screen refresh, so a whole picture appears at once between search steps
d.script(d.whenReceive('draw'), [d.call('draw')]);
d.script(d.define('draw'), [
  d.clearPen(), d.setSize(100),
  d.set('n', 0),
  d.repeat(16, [
    d.change('n', 1),
    d.ifElse(d.listContains('path', d.v('n')), [d.costume('tile lit')], [d.ifElse(d.eq(d.v('n'), d.v('dead')), [d.costume('tile dead')], [d.costume('tile')])]),
    d.gotoXY(sqX(d.v('n')), sqY(d.v('n'))), d.stamp(),
    d.costumeNumber(d.join('face ', d.item('board', d.v('n')))), d.stamp(),
  ]),
  // the path so far, as a line through the squares
  d.penSize(6), d.penColor('#d1495b'), d.penUp(), d.set('n', 0),
  d.repeat(d.len('path'), [d.change('n', 1), d.set('sq', d.item('path', d.v('n'))), d.gotoXY(sqX(d.v('sq')), sqY(d.v('sq'))), d.penDown()]),
  d.penUp(),
  // the stack: one line per letter being tried, newest at the bottom
  d.set('n', 0),
  d.repeat(d.len('letters'), [
    d.change('n', 1),
    d.ifElse(d.gt(d.v('n'), d.len('path')), [d.costume('frame empty')], [d.costume('frame')]),
    d.gotoXY(STACK_X + 88, d.sub(STACK_Y, d.mul(d.sub(d.v('n'), 1), STACK_H))), d.stamp(),
    d.set('text', d.join(d.item('letters', d.v('n')), d.join('  ', d.item('path', d.v('n'))))),
    d.if(d.gt(d.v('n'), d.len('path')), [d.set('text', d.item('letters', d.v('n')))]),
    d.set('tx', STACK_X + 12), d.set('ty', d.sub(STACK_Y, d.mul(d.sub(d.v('n'), 1), STACK_H))), d.call('stamp text'),
  ]),
  d.set('text', d.join(d.join(d.v('tries'), ' squares tried  '), d.join(d.v('backs'), ' steps back'))), d.set('tx', -214), d.set('ty', -132), d.call('stamp text'),
  d.set('text', d.v('status')), d.set('tx', -214), d.set('ty', -154), d.call('stamp text'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const tile = (top, edge) => svg(56, 56, `<rect x="3" y="5" width="50" height="50" rx="9" fill="#000" opacity="0.25"/><rect x="2" y="2" width="50" height="50" rx="9" fill="${top}" stroke="${edge}" stroke-width="2"/><rect x="6" y="6" width="42" height="42" rx="7" fill="none" stroke="#fff" stroke-opacity="0.35"/>`);
const face = (c) => svg(56, 56, `<text x="27" y="37" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="${c === 'q' ? 22 : 28}" fill="#2a2016">${c === 'q' ? 'Qu' : c.toUpperCase()}</text>${'mwnz'.includes(c) ? '<rect x="19" y="42" width="16" height="2" fill="#2a2016"/>' : ''}`);
const frame = (on) => svg(180, 20, `<rect x="1" y="1" width="178" height="18" rx="4" fill="${on ? '#2e3f5c' : '#1a2233'}" stroke="${on ? '#ffd166' : '#3a4a66'}"/>`);
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.!'];
const glyph = (ch) => svg(9, 15, `<text x="4.5" y="11" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#eef2f8">${ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a3346"/><stop offset="1" stop-color="#141a26"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <rect x="18" y="56" width="244" height="244" rx="16" fill="#4a2f1c" stroke="#2b1a0e" stroke-width="3"/>
  <rect x="26" y="64" width="228" height="228" rx="10" fill="#6e4628"/>
  <text x="288" y="70" font-family="Sans Serif" font-size="9" fill="#9fb0cc" letter-spacing="1.5">THE STACK</text>
  <text x="18" y="40" font-family="Sans Serif" font-size="9" fill="#9fb0cc" letter-spacing="1.5">t: TYPE A WORD · r: ROLL A NEW BOARD</text>`);
const { bytes } = await p.write(`${HERE}boggle.sb3`, {
  stage: { builder: s, costumes: [p.costume('table', backdrop, 240, 180)] },
  sprites: [
    { name: 'Finder', builder: f, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    {
      name: 'Board', builder: d, visible: false, costumes: [
        p.costume('tile', tile('#f3e6c8', '#b89a68'), 27, 27), p.costume('tile lit', tile('#ffd166', '#c98b00'), 27, 27), p.costume('tile dead', tile('#f29a8a', '#b24a3a'), 27, 27),
        ...[...'abcdefghijklmnopqrstuvwxyz'].map((c) => p.costume('face ' + c, face(c), 27, 27)),
        p.costume('frame', frame(true), 90, 10), p.costume('frame empty', frame(false), 90, 10),
        ...CH.map((c) => p.costume('g' + c, glyph(c), 4.5, 7.5)),
      ],
    },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (boggle/make-sb3.mjs)',
});
console.log(`boggle.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Finder ${Object.keys(f.blocks).length}, Board ${Object.keys(d.blocks).length}`);
