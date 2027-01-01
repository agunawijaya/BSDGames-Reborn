// Builds factor.sb3: BSD factor(6) splits a number into primes by trial division, but only by primes, taken from
// a table (pr_tbl.c, the same table primes(6) uses). It looks for the smallest prime that divides, divides it out
// as often as it goes, and moves on. Drawn here as a school factor tree.
//
//   node factor/make-sb3.mjs        -> factor/factor.sb3 (+ factor.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const TABLE = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37, 41, 43, 47, 53, 59, 61, 67, 71, 73, 79, 83, 89, 97];
export const MAX_N = 9999; // every number up to 100 x 100 is safe with primes below 100
const ROOT = { x: -150, y: 116 }, STRIP_X = -222, STRIP_W = 18.5, STRIP_Y = 160;

const p = createProject();
p.globals('n', 'val', 'i', 'found', 'tries', 'depth', 'busy', 'x', 'y', 'text', 'tx', 'ty', 'j', 'answer', 'k', 'p', 'slow');
p.lists('primes', 'factors', 'tried', 'tree values', 'tree leaves');
p.listValues('primes', TABLE);
p.broadcasts('factor', 'draw');

// ---- Stage --------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('slow', 1), s.set('n', 360), s.broadcastWait('factor'), s.set('busy', 0)]);
s.script(s.whenKey('t'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.ask(`A whole number from 2 to ${MAX_N}?`), s.set('answer', s.round(s.answer())),
    s.if(s.and(s.gt(s.v('answer'), 1), s.lt(s.v('answer'), MAX_N + 1)), [s.set('n', s.v('answer')), s.broadcastWait('factor')]),
    s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('r'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.set('n', s.rand(2, MAX_N)), s.broadcastWait('factor'), s.set('busy', 0)])]);

// ---- Divider: pr_fact() -----------------------------------------------------------------------------------------
const d = p.target();
d.script(d.whenReceive('factor'), [
  d.set('val', d.v('n')), d.clear('factors'), d.clear('tried'), d.clear('tree values'), d.clear('tree leaves'),
  d.set('tries', 0), d.set('i', 1), d.addTo('tree values', d.v('val')),
  d.broadcastWait('draw'),
  d.repeatUntil(d.eq(d.v('val'), 1), [
    // look for the smallest prime in the table that divides val
    d.set('found', 0),
    d.repeatUntil(d.or(d.eq(d.v('found'), 1), d.gt(d.v('i'), d.len('primes'))), [
      d.change('tries', 1), d.addTo('tried', d.item('primes', d.v('i'))),
      d.ifElse(d.eq(d.mod(d.v('val'), d.item('primes', d.v('i'))), 0), [d.set('found', 1)], [d.change('i', 1)]),
    ]),
    d.ifElse(d.eq(d.v('found'), 0), [
      // past the end of the table: what is left has no factor below 100, so (being under 100 x 100) it is prime
      d.addTo('factors', d.v('val')), d.addTo('tree leaves', d.v('val')), d.set('val', 1), d.addTo('tree values', 1),
    ], [
      // divide this prime out until none are left
      d.set('p', d.item('primes', d.v('i'))),
      d.repeatUntil(d.not(d.eq(d.mod(d.v('val'), d.v('p')), 0)), [
        d.addTo('factors', d.v('p')), d.set('val', d.div(d.v('val'), d.v('p'))),
        d.addTo('tree leaves', d.v('p')), d.addTo('tree values', d.v('val')),
        d.if(d.eq(d.v('slow'), 1), [d.broadcastWait('draw'), d.wait(0.35)]),
      ]),
    ]),
  ]),
  d.broadcastWait('draw'),
]);

// ---- Board: the prime table strip and the factor tree ------------------------------------------------------------
const b = p.target({ 'step': 0, 'wide': 0, 'gap': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', b.mul(7, b.div(b.block('looks_size'), 100))),
  ]),
]);
// a number in a pill (white: still to split; gold: a prime leaf), centred on (x, y)
const pill = (kind) => [
  b.set('wide', b.lengthOf(b.v('text'))), b.costumeNumber(b.join(kind, b.v('wide'))), b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
  b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.v('wide'), 1), 3.5))), b.set('ty', b.v('y')), b.call('stamp text'),
];
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.setSize(100),
  // the table: every prime tried is lit, the ones that divided are gold
  b.set('k', 0),
  b.repeat(b.len('primes'), [
    b.change('k', 1), b.set('x', b.add(STRIP_X, b.mul(b.sub(b.v('k'), 1), STRIP_W))), b.set('y', STRIP_Y),
    b.ifElse(b.listContains('factors', b.item('primes', b.v('k'))), [b.costume('cell gold')], [
      b.ifElse(b.listContains('tried', b.item('primes', b.v('k'))), [b.costume('cell tried')], [b.costume('cell')]),
    ]),
    b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
    b.setSize(80), b.set('text', b.item('primes', b.v('k'))), b.set('tx', b.sub(b.v('x'), b.mul(b.sub(b.lengthOf(b.v('text')), 1), 2.8))), b.set('ty', b.v('y')), b.call('stamp text'), b.setSize(100),
  ]),
  // the tree: a staircase of values, each step dropping its prime to the lower left
  // spacing: roomy for short trees, tighter for deep ones (2 x 2 x ... x 2 = 8192 has 13 steps)
  b.set('gap', b.div(250, b.len('tree values'))), b.if(b.gt(b.v('gap'), 30), [b.set('gap', 30)]),
  b.set('step', 0), b.penColor('#8ea3c7'), b.penSize(2),
  b.repeat(b.len('tree values'), [
    b.change('step', 1),
    b.set('x', b.add(ROOT.x, b.mul(b.sub(b.v('step'), 1), b.mul(b.v('gap'), 1.35)))), b.set('y', b.sub(ROOT.y, b.mul(b.sub(b.v('step'), 1), b.v('gap')))),
    b.if(b.not(b.gt(b.v('step'), b.len('tree leaves'))), [
      b.penUp(), b.gotoXY(b.v('x'), b.v('y')), b.penDown(), b.gotoXY(b.sub(b.v('x'), 26), b.sub(b.v('y'), b.v('gap'))), b.penUp(),
      // the branch to the next value, unless that value is the final 1
      b.if(b.not(b.eq(b.item('tree values', b.add(b.v('step'), 1)), 1)), [b.gotoXY(b.v('x'), b.v('y')), b.penDown(), b.gotoXY(b.add(b.v('x'), b.mul(b.v('gap'), 1.35)), b.sub(b.v('y'), b.v('gap'))), b.penUp()]),
    ]),
    b.if(b.not(b.and(b.eq(b.item('tree values', b.v('step')), 1), b.gt(b.v('step'), 1))), [
      b.set('text', b.item('tree values', b.v('step'))), ...pill('node '),
    ]),
    b.if(b.not(b.gt(b.v('step'), b.len('tree leaves'))), [
      b.set('x', b.sub(b.v('x'), 26)), b.change('y', b.sub(0, b.v('gap'))), b.set('text', b.item('tree leaves', b.v('step'))), ...pill('leaf '),
    ]),
  ]),
  // factor's own output line, and how many primes were tried
  b.set('text', b.join(b.v('n'), ':')), b.set('k', 0),
  b.repeat(b.len('factors'), [b.change('k', 1), b.set('text', b.join(b.v('text'), b.join(' ', b.item('factors', b.v('k')))))]),
  b.set('tx', -222), b.set('ty', -164), b.call('stamp text'),
  b.set('text', b.join(b.v('tries'), ' primes tried')), b.set('tx', 110), b.set('ty', -164), b.call('stamp text'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'0123456789:abcdefghijklmnopqrstuvwxyz'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="11" fill="#1d2433">${ch}</text>`);
const pillSvg = (digits, fill, edge) => { const w = 12 + digits * 7; return svg(w + 2, 18, `<rect x="1" y="1" width="${w}" height="16" rx="8" fill="${fill}" stroke="${edge}" stroke-width="1.5"/>`); };
const cell = (fill, edge) => svg(18, 16, `<rect x="1" y="1" width="16" height="14" rx="3" fill="${fill}" stroke="${edge}"/>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9f0f7"/><stop offset="1" stop-color="#d4dfeb"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  ${Array.from({ length: 24 }, (_, k) => `<line x1="0" y1="${40 + k * 14}" x2="480" y2="${40 + k * 14}" stroke="#c6d4e3" stroke-width="0.8"/>`).join('')}
  <line x1="38" y1="34" x2="38" y2="330" stroke="#e3a0a0" stroke-width="1"/>
  <rect x="6" y="6" width="468" height="28" rx="5" fill="#ffffff" stroke="#b7c6d8"/>
  <rect x="6" y="334" width="468" height="22" rx="5" fill="#ffffff" stroke="#b7c6d8"/>
  <text x="470" y="52" text-anchor="end" font-family="Sans Serif" font-size="9" fill="#6b7d94">t: type a number · r: random</text>`);
const { bytes } = await p.write(`${HERE}factor.sb3`, {
  stage: { builder: s, costumes: [p.costume('squared paper', backdrop, 240, 180)] },
  sprites: [
    { name: 'Divider', builder: d, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    {
      name: 'Board', builder: b, visible: false, costumes: [
        ...[1, 2, 3, 4].map((k) => p.costume('node ' + k, pillSvg(k, '#ffffff', '#6b7d94'), (14 + k * 7) / 2, 9)),
        ...[1, 2, 3, 4].map((k) => p.costume('leaf ' + k, pillSvg(k, '#ffd166', '#c98b00'), (14 + k * 7) / 2, 9)),
        p.costume('cell', cell('#ffffff', '#b7c6d8'), 9, 8), p.costume('cell tried', cell('#dbe7f7', '#6b8fc7'), 9, 8), p.costume('cell gold', cell('#ffd166', '#c98b00'), 9, 8),
        ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7)),
      ],
    },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (factor/make-sb3.mjs)',
});
console.log(`factor.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Divider ${Object.keys(d.blocks).length}, Board ${Object.keys(b.blocks).length}`);
