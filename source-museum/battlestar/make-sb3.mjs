// Builds battlestar.sb3: how battlestar (parse.c) finds the words you type. Its 171 words live in a hash table of
// 256 buckets. hash() turns a word into a bucket number: for each letter, add its character code, multiply by 81 and
// keep the low 8 bits. install() puts every word at the front of its bucket's chain; lookup() walks one chain,
// comparing, instead of the whole vocabulary.
//
//   node battlestar/make-sb3.mjs        -> battlestar/battlestar.sb3 (+ battlestar.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';
import { WORDS, KIND_NAMES, HASHSIZE, HASHMUL } from './words.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// character codes, without the capitals: Scratch compares text without case, and getcom() lower-cases what you type
const CODES = Array.from({ length: 94 }, (_, i) => 33 + i).filter((c) => c < 65 || c > 90);
const BX = -226, BY = 146, BW = 14;          // bucket b at (BX + (b mod 16) * BW, BY - floor(b / 16) * BW)

const p = createProject();
p.globals('busy', 'word', 'h', 'i', 'w', 'code', 'found', 'compares', 'picked', 'dupes', 'x', 'y', 'text', 'tx', 'ty', 'j', 'used', 'longest', 'record');
p.lists('vocab', 'kind', 'next', 'head', 'chain len', 'chars', 'codes', 'steps', 'chain', 'kind names');
p.listValues('vocab', WORDS.map((w) => w.word));
p.listValues('kind', WORDS.map((w) => w.kind + 1));
p.listValues('next', WORDS.map(() => 0));
p.listValues('head', Array(HASHSIZE).fill(0));
p.listValues('chain len', Array(HASHSIZE).fill(0));
p.listValues('chars', CODES.map((c) => String.fromCharCode(c)));
p.listValues('codes', CODES);
p.listValues('steps', []);
p.listValues('chain', []);
p.listValues('kind names', KIND_NAMES);
p.broadcasts('install', 'look up', 'draw');

// ---- Stage: keys --------------------------------------------------------------------------------------------------
const s = p.target();
const show = () => [s.broadcastWait('look up'), s.broadcastWait('draw')];
// it opens on "shoes": the last of four words in bucket 242
s.script(s.whenFlag(), [s.set('busy', 1), s.broadcastWait('install'), s.set('picked', 18), s.set('word', s.item('vocab', 18)), ...show(), s.set('busy', 0)]);
s.script(s.whenKey('right arrow'), [s.set('picked', s.add(s.mod(s.v('picked'), WORDS.length), 1)), s.set('word', s.item('vocab', s.v('picked'))), ...show()]);
s.script(s.whenKey('left arrow'), [s.set('picked', s.add(s.mod(s.add(s.v('picked'), WORDS.length - 2), WORDS.length), 1)), s.set('word', s.item('vocab', s.v('picked'))), ...show()]);
s.script(s.whenKey('space'), [s.ask('Type a word for battlestar:'), s.set('word', s.answer()), ...show()]);

// ---- Parser: hash(), lookup(), install() ------------------------------------------------------------------------------
const c = p.target();
// hash(word) -> h. With 'record' set, each step is written to the list 'steps'
c.script(c.define('hash word'), [
  c.set('h', 0), c.set('i', 0), c.clear('steps'),
  c.repeatUntil(c.or(c.gt(c.v('i'), c.sub(c.lengthOf(c.v('word')), 1)), c.eq(c.letterOf(c.add(c.v('i'), 1), c.v('word')), ' ')), [
    c.change('i', 1),
    c.set('code', c.item('codes', c.indexOf('chars', c.letterOf(c.v('i'), c.v('word'))))),
    c.set('h', c.mod(c.mul(c.add(c.v('h'), c.v('code')), HASHMUL), HASHSIZE)),        // hashval += c; *= 81; &= 255
    c.if(c.eq(c.v('record'), 1), [c.addTo('steps', c.join(c.join(c.join(c.letterOf(c.v('i'), c.v('word')), '  +'), c.v('code')), c.join('  x81 &255 = ', c.v('h'))))]),
  ]),
]);
// lookup(word) -> found (0 if none) and compares: walk the chain of bucket h
c.script(c.define('lookup'), [
  c.call('hash word'),
  c.set('w', c.item('head', c.add(c.v('h'), 1))), c.set('found', 0), c.set('compares', 0), c.clear('chain'),
  c.repeatUntil(c.or(c.eq(c.v('w'), 0), c.gt(c.v('found'), 0)), [
    c.addTo('chain', c.v('w')), c.change('compares', 1),
    c.ifElse(c.eq(c.item('vocab', c.v('w')), c.v('word')), [c.set('found', c.v('w'))], [c.set('w', c.item('next', c.v('w')))]),
  ]),
]);
// install(): every word, in wlist[] order, goes to the front of its chain
c.script(c.whenReceive('install'), [
  c.set('record', 0), c.set('dupes', 0), c.set('j', 0),
  c.repeat(HASHSIZE, [c.change('j', 1), c.replace('head', c.v('j'), 0), c.replace('chain len', c.v('j'), 0)]),
  c.set('picked', 0),
  c.repeat(WORDS.length, [
    c.change('picked', 1), c.set('word', c.item('vocab', c.v('picked'))),
    c.call('lookup'),
    c.ifElse(c.eq(c.v('found'), 0), [
      c.replace('next', c.v('picked'), c.item('head', c.add(c.v('h'), 1))),
      c.replace('head', c.add(c.v('h'), 1), c.v('picked')),
      c.replace('chain len', c.add(c.v('h'), 1), c.add(c.item('chain len', c.add(c.v('h'), 1)), 1)),
    ], [c.change('dupes', 1)]),                                                       // "Multiply defined"
  ]),
  c.set('used', 0), c.set('longest', 0), c.set('j', 0),
  c.repeat(HASHSIZE, [c.change('j', 1), c.if(c.gt(c.item('chain len', c.v('j')), 0), [c.change('used', 1)]), c.if(c.gt(c.item('chain len', c.v('j')), c.v('longest')), [c.set('longest', c.item('chain len', c.v('j')))])]),
]);
c.script(c.whenReceive('look up'), [c.set('record', 1), c.call('lookup'), c.set('record', 0)]);

// ---- Screen: the picture -----------------------------------------------------------------------------------------------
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
  b.repeat(HASHSIZE, [
    b.set('x', b.add(BX, b.mul(b.mod(b.v('q'), 16), BW))), b.set('y', b.sub(BY, b.mul(b.mathop('floor', b.div(b.v('q'), 16)), BW))),
    b.change('q', 1),
    b.costumeNumber(b.join('bucket ', b.item('chain len', b.v('q')))), b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
  ]),
  b.costume('ring'), b.gotoXY(b.add(BX, b.mul(b.mod(b.v('h'), 16), BW)), b.sub(BY, b.mul(b.mathop('floor', b.div(b.v('h'), 16)), BW))), b.stamp(),
  // the hashing, letter by letter
  b.set('text', b.join('word: ', b.v('word'))), b.set('tx', 14), b.set('ty', 146), b.call('stamp text'),
  b.set('q', 0),
  b.repeat(b.len('steps'), [b.change('q', 1), b.if(b.lt(b.v('q'), 11), [b.set('text', b.item('steps', b.v('q'))), b.set('tx', 14), b.set('ty', b.sub(128, b.mul(b.v('q'), 15))), b.call('stamp text')])]),
  // the chain it walked
  b.set('text', b.join(b.join('bucket ', b.v('h')), b.join(':  ', b.join(b.v('compares'), ' compared')))), b.set('tx', -226), b.set('ty', -92), b.call('stamp text'),
  b.set('q', 0), b.set('text', ''),
  b.repeat(b.len('chain'), [b.change('q', 1), b.set('text', b.join(b.v('text'), b.join(b.item('vocab', b.item('chain', b.v('q'))), ' > ')))]),
  b.if(b.eq(b.v('found'), 0), [b.set('text', b.join(b.v('text'), 'end'))]),
  b.set('tx', -226), b.set('ty', -112), b.call('stamp text'),
  b.ifElse(b.gt(b.v('found'), 0), [b.set('text', b.join(b.join(b.v('word'), ' is a word: '), b.item('kind names', b.item('kind', b.v('found')))))], [b.set('text', 'not a word battlestar knows')]),
  b.set('tx', -226), b.set('ty', -136), b.call('stamp text'),
  b.set('text', b.join(b.join('171 words in ', b.v('used')), b.join(' of 256 buckets, longest chain ', b.v('longest')))), b.set('tx', -226), b.set('ty', -160), b.call('stamp text'),
]);

// ---- pictures -----------------------------------------------------------------------------------------------------
const bucket = (n) => svg(14, 14, `<rect x="1" y="1" width="12" height="12" rx="2" fill="${['#15202b', '#2f6f8f', '#48a7c9', '#8fd6ee', '#e8fbff'][n]}" stroke="#0a1118" stroke-width="0.6"/>`);
const CH = [...new Set([...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:().,-+&><\'', ...CODES.map((c) => String.fromCharCode(c))])];
const esc = (ch) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[ch] ?? ch);
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#d7f2ff">${esc(ch)}</text>`);
const backdrop = svg(480, 360, `
  <rect width="480" height="360" fill="#081019"/>
  <rect x="6" y="20" width="236" height="236" rx="5" fill="#0c1823" stroke="#23465c"/>
  <text x="12" y="14" font-family="Sans Serif" font-size="9" fill="#8fc3dc" letter-spacing="0.5">← → WALK THE VOCABULARY · SPACE TYPE A WORD · 256 BUCKETS, BRIGHTER = LONGER CHAIN</text>
  <rect x="248" y="20" width="226" height="236" rx="5" fill="#0c1823" stroke="#23465c"/>
  <rect x="6" y="262" width="468" height="92" rx="5" fill="#0c1823" stroke="#23465c"/>`);
const ring = svg(18, 18, '<rect x="1.5" y="1.5" width="15" height="15" rx="3" fill="none" stroke="#ffd166" stroke-width="2.2"/>');
const { bytes } = await p.write(`${HERE}battlestar.sb3`, {
  stage: { builder: s, costumes: [p.costume('console', backdrop, 240, 180)] },
  sprites: [
    { name: 'Parser', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Screen', builder: b, visible: false, costumes: [...[0, 1, 2, 3, 4].map((n) => p.costume('bucket ' + n, bucket(n), 7, 7)), p.costume('ring', ring, 9, 9), ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (battlestar/make-sb3.mjs)',
});
console.log(`battlestar.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Parser ${Object.keys(c.blocks).length}, Screen ${Object.keys(b.blocks).length}`);
