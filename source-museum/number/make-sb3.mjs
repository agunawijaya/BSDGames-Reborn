// Builds number.sb3: BSD number(6) reads a number aloud in English words. The trick is to cut the digits
// into groups of three from the right: every group is read the same way ("nine hundred eighty-four"),
// then gets a big-number name (thousand, million, billion) according to how many groups follow it.
//
//   node number/make-sb3.mjs        -> number/number.sb3 (+ number.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const MAX_DIGITS = 12;
const DW = 30, GAP = 18, DIGIT_Y = 92, LABEL_Y = 44; // digit board layout

const p = createProject();
p.globals('input', 'number', 'words', 'part', 'v', 'h', 't', 'i', 'len', 'pos', 'size', 'left', 'first', 'busy', 'x0', 'g', 'c');
p.lists('ones', 'tens', 'big', 'lines');
p.broadcasts('read', 'draw');

// ---- Stage: the word lists from number.c and the keys ---------------------------------------------------
const s = p.target();
const ONES = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen',
  'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BIG = ['thousand', 'million', 'billion'];
s.script(s.whenFlag(), [
  s.set('busy', 1),
  s.clear('ones'), ...ONES.map((w) => s.addTo('ones', w)),
  s.clear('tens'), ...TENS.map((w) => s.addTo('tens', w)),
  s.clear('big'), ...BIG.map((w) => s.addTo('big', w)),
  s.set('input', '1984'), s.broadcastWait('read'),
  s.set('busy', 0),
]);
s.script(s.whenKey('space'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.ask(`Type a whole number (up to ${MAX_DIGITS} digits)`), s.set('input', s.answer()),
    s.broadcastWait('read'), s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('r'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1),
    // a random number with 1 to 12 digits, built digit by digit so it never turns into 1e+11
    s.set('input', s.rand(1, 9)), s.repeat(s.rand(0, MAX_DIGITS - 1), [s.set('input', s.join(s.v('input'), s.rand(0, 9)))]),
    s.broadcastWait('read'), s.set('busy', 0),
  ]),
]);

// ---- Reader: number.c's unit() and number() -----------------------------------------------------------------
const r = p.target();
// My Block "read a group": the group's value v (0..999) in words, left in "part"
r.script(r.define('read a group'), [
  r.set('part', ''),
  r.set('h', r.mathop('floor', r.div(r.v('v'), 100))), r.set('t', r.mod(r.v('v'), 100)),
  r.if(r.gt(r.v('h'), 0), [r.set('part', r.join(r.item('ones', r.v('h')), ' hundred'))]),
  r.if(r.gt(r.v('t'), 0), [
    r.if(r.not(r.eq(r.v('part'), '')), [r.set('part', r.join(r.v('part'), ' '))]),
    r.ifElse(r.lt(r.v('t'), 20), [r.set('part', r.join(r.v('part'), r.item('ones', r.v('t'))))], [
      r.set('part', r.join(r.v('part'), r.item('tens', r.mathop('floor', r.div(r.v('t'), 10))))),
      r.if(r.gt(r.mod(r.v('t'), 10), 0), [r.set('part', r.join(r.join(r.v('part'), '-'), r.item('ones', r.mod(r.v('t'), 10))))]),
    ]),
  ]),
]);
r.script(r.whenFlag(), [r.show(), r.gotoXY(-170, -124)]);
r.script(r.whenReceive('read'), [
  // keep only a clean string of digits without leading zeros
  r.set('number', ''), r.set('i', 0), r.set('c', 'ok'),
  r.repeat(r.lengthOf(r.v('input')), [
    r.change('i', 1),
    r.ifElse(r.contains('0123456789', r.letterOf(r.v('i'), r.v('input'))), [
      r.if(r.not(r.and(r.eq(r.v('number'), ''), r.eq(r.letterOf(r.v('i'), r.v('input')), '0'))), [
        r.set('number', r.join(r.v('number'), r.letterOf(r.v('i'), r.v('input')))),
      ]),
    ], [r.if(r.not(r.eq(r.letterOf(r.v('i'), r.v('input')), ' ')), [r.set('c', 'bad')])]),
  ]),
  r.if(r.and(r.eq(r.v('number'), ''), r.eq(r.v('c'), 'ok')), [r.set('number', '0')]),
  r.ifElse(r.eq(r.v('c'), 'bad'), [r.set('words', ''), r.say('Digits only, please. Press space to try again.')], [
    r.ifElse(r.gt(r.lengthOf(r.v('number')), MAX_DIGITS), [r.set('words', ''), r.say(`Up to ${MAX_DIGITS} digits, please (that is up to 999 billion).`)], [
      // unit(): the first group takes the leftover digits (len mod 3), every later group takes three
      r.clear('lines'), r.set('words', ''),
      r.set('len', r.lengthOf(r.v('number'))), r.set('left', r.v('len')), r.set('pos', 1),
      r.set('first', r.mod(r.v('len'), 3)), r.if(r.eq(r.v('first'), 0), [r.set('first', 3)]),
      r.set('size', r.v('first')),
      r.repeatUntil(r.eq(r.v('left'), 0), [
        r.set('v', 0),
        r.repeat(r.v('size'), [r.set('v', r.add(r.mul(r.v('v'), 10), r.letterOf(r.v('pos'), r.v('number')))), r.change('pos', 1)]),
        r.change('left', r.sub(0, r.v('size'))),
        r.call('read a group'),
        r.if(r.not(r.eq(r.v('part'), '')), [
          r.if(r.gt(r.v('left'), 0), [r.set('part', r.join(r.join(r.v('part'), ' '), r.item('big', r.div(r.v('left'), 3))))]),
          r.addTo('lines', r.join(r.v('part'), '.')), // number.c prints each group on its own line
          r.if(r.not(r.eq(r.v('words'), '')), [r.set('words', r.join(r.v('words'), ' '))]),
          r.set('words', r.join(r.v('words'), r.v('part'))),
        ]),
        r.set('size', 3),
      ]),
      r.if(r.eq(r.v('words'), ''), [r.set('words', 'zero'), r.addTo('lines', 'zero.')]),
      r.say(r.v('words')),
    ]),
  ]),
  r.broadcastWait('draw'),
]);

// ---- Board: the digits in coloured groups of three, with each group's name under it ------------------------
const b = p.target();
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [
  b.clearPen(),
  b.if(b.not(b.eq(b.v('words'), '')), [b.call('draw digits')]),
]);
b.script(b.define('draw digits'), [
  b.set('len', b.lengthOf(b.v('number'))),
  b.set('first', b.mod(b.v('len'), 3)), b.if(b.eq(b.v('first'), 0), [b.set('first', 3)]),
  // total width: every digit plus a gap between groups, centred on the stage
  b.set('x0', b.add(b.mul(b.sub(b.v('len'), 1), DW / -2), b.mul(b.mathop('floor', b.div(b.sub(b.v('len'), 1), 3)), GAP / -2))),
  b.set('i', 0),
  b.repeat(b.v('len'), [
    b.change('i', 1),
    b.set('g', b.mathop('floor', b.div(b.add(b.sub(b.v('i'), 1), b.sub(3, b.v('first'))), 3))), // group number, 0 = leftmost
    b.set('c', b.add(b.v('x0'), b.add(b.mul(b.sub(b.v('i'), 1), DW), b.mul(b.v('g'), GAP)))),
    b.clearEffects(), b.if(b.eq(b.mod(b.v('g'), 2), 1), [b.setColorEffect(72)]),
    b.costumeNumber(1), b.gotoXY(b.v('c'), DIGIT_Y), b.stamp(),
    b.costumeNumber(b.add(b.letterOf(b.v('i'), b.v('number')), 5)), b.stamp(), // costumes 5..14 are d0..d9
    // under the last digit of a group: a bracket as wide as the group, and its big-number name
    b.if(b.eq(b.mod(b.sub(b.add(b.v('i'), 3), b.v('first')), 3), 0), [
      b.set('left', b.div(b.sub(b.v('len'), b.v('i')), 3)),
      b.ifElse(b.eq(b.v('g'), 0), [b.set('size', b.v('first'))], [b.set('size', 3)]),
      b.set('t', b.sub(b.v('c'), b.mul(b.sub(b.v('size'), 1), DW / 2))), // the group's centre
      b.costumeNumber(b.add(1, b.v('size'))), b.gotoXY(b.v('t'), LABEL_Y + 20), b.stamp(),
      b.if(b.gt(b.v('left'), 0), [b.costumeNumber(b.add(14, b.v('left'))), b.gotoXY(b.v('t'), LABEL_Y), b.stamp()]),
    ]),
  ]),
  b.clearEffects(),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
// seven-segment digits with bevelled segments, like a 1970s LED display
const SEG = {
  a: 'M5 2 L21 2 L18 6 L8 6 Z', b: 'M22 3 L22 20 L18 17 L18 7 Z', c: 'M22 24 L22 41 L18 37 L18 27 Z',
  d: 'M5 42 L21 42 L18 38 L8 38 Z', e: 'M4 24 L4 41 L8 37 L8 27 Z', f: 'M4 3 L4 20 L8 17 L8 7 Z',
  g: 'M6 22 L9 19.5 L17 19.5 L20 22 L17 24.5 L9 24.5 Z',
};
const DIGITS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'];
const digitSvg = (on) => svg(26, 44, Object.entries(SEG).map(([k, d]) =>
  `<path d="${d}" fill="${on.includes(k) ? '#ffb000' : '#3a2a10'}" ${on.includes(k) ? 'stroke="#ffe08a" stroke-width="0.6"' : ''}/>`).join(''));
const slot = svg(28, 50, '<rect x="1" y="1" width="26" height="48" rx="4" fill="#1d130a" stroke="#4a3418"/>');
const bracket = (n) => svg(n * 30 + 2, 12, `<path d="M3 2 L3 8 L${n * 30 - 1} 8 L${n * 30 - 1} 2" fill="none" stroke="#ffb000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`);
const label = (text) => svg(110, 22, `<text x="55" y="16" text-anchor="middle" font-family="Sans Serif" font-size="15" fill="#ffd27a">${text}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a2f3d"/><stop offset="1" stop-color="#1b1f2a"/></linearGradient>
  <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5a34"/><stop offset="1" stop-color="#5e3a1f"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#wall)"/>
  <rect x="28" y="30" width="424" height="150" rx="14" fill="#120c06" stroke="#4a3418" stroke-width="3"/>
  <rect x="36" y="38" width="408" height="134" rx="9" fill="#170f07"/>
  <text x="240" y="52" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#7a5a2a" letter-spacing="3">NUMBER · READS IN GROUPS OF THREE</text>
  ${[70, 110, 150].map((x) => `<circle cx="${x}" cy="166" r="2" fill="#4a3418"/>`).join('')}
  <rect x="0" y="262" width="480" height="98" fill="url(#desk)"/>
  <rect x="0" y="262" width="480" height="5" fill="#a87448"/>
  ${[0, 1, 2, 3, 4, 5].map((k) => `<path d="M${k * 90 - 20} 290 q 40 -6 90 2" stroke="#6e4527" stroke-width="1.5" fill="none" opacity="0.6"/>`).join('')}`);
// the Reader: a beige 1980s terminal with a green screen
const terminal = svg(124, 118, `
  <rect x="14" y="4" width="96" height="76" rx="10" fill="#e8dcc0" stroke="#8c7a5a" stroke-width="2"/>
  <rect x="24" y="13" width="76" height="54" rx="6" fill="#0d1f12" stroke="#5c5138" stroke-width="2"/>
  <rect x="27" y="16" width="70" height="48" rx="5" fill="#123d1f" opacity="0.6"/>
  <text x="32" y="32" font-family="Sans Serif" font-size="10" fill="#6cff8e">$ number</text>
  <rect x="32" y="40" width="7" height="11" fill="#6cff8e"><animate attributeName="opacity" values="1;0;1" dur="1s" repeatCount="indefinite"/></rect>
  <path d="M30 18 Q 60 14 92 19" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.15"/>
  <circle cx="96" cy="73" r="2.5" fill="#61d36f"/><rect x="26" y="71" width="30" height="3" rx="1.5" fill="#b9aa86"/>
  <path d="M40 80 L84 80 L88 88 L36 88 Z" fill="#cdbf9f" stroke="#8c7a5a" stroke-width="1.5"/>
  <path d="M6 92 L118 92 L122 112 L2 112 Z" fill="#ddd0b2" stroke="#8c7a5a" stroke-width="2"/>
  ${Array.from({ length: 3 }, (_, row) => Array.from({ length: 11 - row }, (_, k) =>
    `<rect x="${12 + row * 4 + k * 9.6}" y="${95 + row * 5.3}" width="7.6" height="4.2" rx="1" fill="#f4ecd8" stroke="#a39372" stroke-width="0.6"/>`).join('')).join('')}
  <rect x="34" y="107" width="56" height="3.5" rx="1" fill="#f4ecd8" stroke="#a39372" stroke-width="0.6"/>`);
const { bytes } = await p.write(`${HERE}number.sb3`, {
  stage: { builder: s, costumes: [p.costume('desk', backdrop, 240, 180)] },
  sprites: [
    { name: 'Reader', builder: r, costumes: [p.costume('terminal', terminal, 62, 59)] },
    {
      name: 'Board', builder: b, visible: false, costumes: [
        p.costume('slot', slot, 14, 25), ...[1, 2, 3].map((n) => p.costume('bracket ' + n, bracket(n), n * 15 + 1, 6)),
        ...DIGITS.map((on, d) => p.costume('d' + d, digitSvg(on), 13, 22)),
        ...BIG.map((w) => p.costume(w, label(w), 55, 11)),
      ],
    },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (number/make-sb3.mjs)',
});
console.log(`number.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Reader ${Object.keys(r.blocks).length}, Board ${Object.keys(b.blocks).length}`);
