// Builds primes.sb3: the sieve of Eratosthenes the way BSD primes(6) runs it. The table holds only odd
// numbers (cell k is the number 2k + 1), so the multiples of a prime p sit exactly p cells apart and
// crossing them out is "q += factor", no division anywhere.
//
//   node primes/make-sb3.mjs        -> primes/primes.sb3 (+ primes.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const COLS = 15, ROWS = 12, N = COLS * ROWS, LAST = 2 * N - 1; // odd numbers 1, 3, 5 ... 359
const CW = 30, CH = 28, TOP = 156;                              // grid starts under a 24 px strip
const OPEN = 1, PRIME = 2, OUT = 3, NOW = 4, DIGIT0 = 5, STRIKE = 15; // costume numbers

const p = createProject();
p.globals('factor', 'q', 'k', 'n', 'look', 'crossed out', 'primes found', 'round', 'busy', 'auto', 'done', 'delay', 'count');
p.lists('table');
p.broadcasts('reset', 'round');

// ---- Stage: keys -------------------------------------------------------------------------------------
const s = p.target();
const free = () => s.and(s.eq(s.v('busy'), 0), s.eq(s.v('auto'), 0));
s.script(s.whenFlag(), [s.set('busy', 1), s.set('auto', 0), s.set('delay', 0.04), s.broadcastWait('reset'), s.set('busy', 0)]);
s.script(s.whenKey('space'), [s.if(s.and(free(), s.eq(s.v('done'), 0)), [s.broadcast('round')])]);
s.script(s.whenKey('a'), [
  s.if(s.and(free(), s.eq(s.v('done'), 0)), [
    s.set('auto', 1),
    s.repeatUntil(s.eq(s.v('done'), 1), [s.broadcastWait('round')]),
    s.set('auto', 0),
  ]),
]);
s.script(s.whenKey('r'), [s.if(free(), [s.set('busy', 1), s.broadcastWait('reset'), s.set('busy', 0)])]);

// ---- Sieve: draws the table and does the crossing out ------------------------------------------------
const b = p.target();
const cellOf = (number) => b.add(b.div(b.sub(number, 1), 2), 1); // list position of an odd number
const xOf = () => b.add(-225 + CW / 2, b.mul(b.mod(b.v('k'), COLS), CW));
const yOf = () => b.sub(TOP - CH / 2, b.mul(b.mathop('floor', b.div(b.v('k'), COLS)), CH));
const digit = (power, dx) => [
  b.costumeNumber(b.add(DIGIT0, b.mod(b.mathop('floor', b.div(b.v('n'), power)), 10))),
  b.gotoXY(b.add(xOf(), dx), yOf()), b.stamp(),
];
// My Block "draw cell": stamp cell k in style "look": a card, the number 2k + 1 in seven-segment digits,
// a strike if crossed out
const drawCell = () => [b.call('draw cell')];
b.script(b.define('draw cell'), [
  b.costumeNumber(b.v('look')), b.gotoXY(xOf(), yOf()), b.stamp(),
  b.set('n', b.add(b.mul(b.v('k'), 2), 1)),
  b.ifElse(b.lt(b.v('n'), 10), digit(1, 0), [
    b.ifElse(b.lt(b.v('n'), 100), [...digit(10, -5), ...digit(1, 5)], [...digit(100, -8), ...digit(10, 0), ...digit(1, 8)]),
  ]),
  b.if(b.eq(b.v('look'), OUT), [b.costumeNumber(STRIKE), b.gotoXY(xOf(), yOf()), b.stamp()]),
]);

b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('reset'), [
  b.clearPen(), b.clear('table'), b.repeat(N, [b.addTo('table', 1)]),
  b.replace('table', 1, 0), // 1 is not a prime
  b.set('factor', 1), b.set('crossed out', 0), b.set('round', 0), b.set('done', 0), b.set('primes found', '?'),
  b.call('draw board'),
]);
// My Block "draw board", run without screen refresh so the whole table appears at once
b.script(b.define('draw board'), [
  b.set('k', 0),
  b.repeat(N, [b.ifElse(b.eq(b.item('table', b.add(b.v('k'), 1)), 1), [b.set('look', OPEN)], [b.set('look', OUT)]), ...drawCell(), b.change('k', 1)]),
]);
b.script(b.whenReceive('round'), [
  b.set('busy', 1),
  // the next number still standing is the next prime
  b.change('factor', 2),
  b.repeatUntil(b.eq(b.item('table', cellOf(b.v('factor'))), 1), [b.change('factor', 2)]),
  b.ifElse(b.gt(b.mul(b.v('factor'), b.v('factor')), LAST), [
    // no factor left below the square root: everything still standing is prime
    b.set('done', 1), b.set('count', 1), b.set('k', 0), // count starts at 1 for the number 2
    b.repeat(N, [
      b.if(b.eq(b.item('table', b.add(b.v('k'), 1)), 1), [b.change('count', 1), b.set('look', PRIME), ...drawCell()]),
      b.change('k', 1),
    ]),
    b.set('primes found', b.v('count')),
  ], [
    b.change('round', 1),
    b.set('k', b.div(b.sub(b.v('factor'), 1), 2)), b.set('look', NOW), ...drawCell(),
    b.set('q', b.div(b.sub(b.mul(b.v('factor'), b.v('factor')), 1), 2)), // start at factor²
    b.repeatUntil(b.gt(b.v('q'), N - 1), [
      b.if(b.eq(b.item('table', b.add(b.v('q'), 1)), 1), [
        b.replace('table', b.add(b.v('q'), 1), 0), b.change('crossed out', 1),
        b.set('k', b.v('q')), b.set('look', OUT), ...drawCell(),
        b.wait(b.v('delay')),
      ]),
      b.change('q', b.v('factor')), // primes.c: q += factor
    ]),
    b.set('k', b.div(b.sub(b.v('factor'), 1), 2)), b.set('look', PRIME), ...drawCell(),
  ]),
  b.set('busy', 0),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const card = (fill, stroke, width = 1) => svg(28, 26, `<rect x="${width / 2 + 0.5}" y="${width / 2 + 0.5}" width="${27 - width}" height="${25 - width}" rx="5" fill="${fill}" stroke="${stroke}" stroke-width="${width}"/>`);
const SEG = { a: [0, 0, 5, 0], b: [5, 0, 5, 5.5], c: [5, 5.5, 5, 11], d: [0, 11, 5, 11], e: [0, 5.5, 0, 11], f: [0, 0, 0, 5.5], g: [0, 5.5, 5, 5.5] };
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const digitSvg = (segs) => svg(10, 15, [...segs].map((k) => { const [x1, y1, x2, y2] = SEG[k]; return `<line x1="${x1 + 2}" y1="${y1 + 2}" x2="${x2 + 2}" y2="${y2 + 2}" stroke="#1b2436" stroke-width="1.6" stroke-linecap="round"/>`; }).join(''));
const backdrop = svg(480, 360, `<rect width="480" height="360" fill="#f7f3ea"/><rect width="480" height="24" fill="#1b2436"/>`);
const costumes = [
  p.costume('open', card('#ffffff', '#c9c2b3'), 14, 13),
  p.costume('prime', card('#ffd166', '#c98b00', 1.5), 14, 13),
  p.costume('out', card('#e4e0d7', '#d2ccbf'), 14, 13),
  p.costume('sieving', card('#ffd166', '#d1495b', 3), 14, 13),
  ...DIGITS.map((segs, d) => p.costume('digit ' + d, digitSvg(segs), 4.5, 7.5)),
  p.costume('strike', svg(28, 26, `<line x1="5" y1="20" x2="23" y2="6" stroke="#d1495b" stroke-width="2" stroke-linecap="round" opacity="0.75"/>`), 14, 13),
];
const { bytes } = await p.write(`${HERE}primes.sb3`, {
  stage: { builder: s, costumes: [p.costume('paper', backdrop, 240, 180)] },
  sprites: [{ name: 'Sieve', builder: b, costumes, visible: false }],
  monitors: ['factor', 'crossed out', 'primes found'],
  extensions: ['pen'],
  agent: 'BSDGames source museum (primes/make-sb3.mjs)',
});
console.log(`primes.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Sieve ${Object.keys(b.blocks).length}`);
