// Builds caesar.sb3: BSD caesar(6) breaks a Caesar cipher with no key. It counts how often each letter
// appears, then tries all 26 shifts and scores each one against how common the letters are in English
// (using logarithms, so rare letters count heavily against a shift). The best score wins.
//
//   node caesar/make-sb3.mjs        -> caesar/caesar.sb3 (+ caesar.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// caesar.c's letter frequencies, per cent, "taken from some unix(tm) documentation"
const STDF = [7.97, 1.35, 3.61, 4.78, 12.37, 2.01, 1.46, 4.49, 6.39, 0.04, 0.42, 3.81, 2.69, 5.92, 6.96, 2.91, 0.08, 6.63,
  8.77, 9.68, 2.62, 0.81, 1.88, 0.23, 2.07, 0.06];
const ABC = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const MARKS = [...".,!?'-:;"];
const SAMPLES = [
  'JULIUS CAESAR MOVED EVERY LETTER THREE PLACES ALONG THE ALPHABET TO HIDE HIS ORDERS.',
  'MEET ME AT THE OLD OAK TREE WHEN THE CLOCK STRIKES NINE, AND BRING THE MAP.',
  'COUNTING LETTERS IS ENOUGH TO BREAK A CODE THAT ONLY SHIFTS THE ALPHABET.',
];
const PER_ROW = 30, MAX_LEN = 90, CW = 14, TEXT_X = -203, SECRET_Y = 146, SHOWN_Y = 60, ROW_H = 19;
const BAR_X = -28, BAR_STEP = 9.6, BAR_BASE = -150, BAR_MAX = 132;
const WHEEL = { x: -150, y: -90 };

const p = createProject();
p.globals('secret', 'shown', 'shift', 'winner', 'dot', 'best', 'try', 'i', 'c', 'k', 'out', 'text', 'src', 'busy',
  'lo', 'hi', 'h', 'sample', 'ink', 'y0', 'cracked', 'col', 'row', 'j', 'wl');
p.lists('alphabet', 'stdf', 'obs', 'scores', 'samples');
p.broadcasts('redraw', 'turn wheel');

// ---- Stage: tables, messages and the keys ----------------------------------------------------------------
const s = p.target();
// My Block "rotate": out = src with every letter moved "k" places along the alphabet (caesar.c's ROTATE)
s.script(s.define('rotate'), [
  s.set('out', ''), s.set('i', 0),
  s.repeat(s.lengthOf(s.v('src')), [
    s.change('i', 1), s.set('c', s.letterOf(s.v('i'), s.v('src'))),
    s.set('h', s.indexOf('alphabet', s.v('c'))),
    s.ifElse(s.gt(s.v('h'), 0), [s.set('out', s.join(s.v('out'), s.item('alphabet', s.add(s.mod(s.add(s.sub(s.v('h'), 1), s.v('k')), 26), 1))))],
      [s.set('out', s.join(s.v('out'), s.v('c')))]),
  ]),
]);
// My Block "crack": caesar.c's main loop. Count the letters, score all 26 shifts, keep the best
s.script(s.define('crack'), [
  s.clear('obs'), s.repeat(26, [s.addTo('obs', 0)]),
  s.set('i', 0),
  s.repeat(s.lengthOf(s.v('secret')), [
    s.change('i', 1), s.set('h', s.indexOf('alphabet', s.letterOf(s.v('i'), s.v('secret')))),
    s.if(s.gt(s.v('h'), 0), [s.replace('obs', s.v('h'), s.add(s.item('obs', s.v('h')), 1))]),
  ]),
  s.clear('scores'), s.set('try', 0), s.set('winner', 0),
  s.repeat(26, [
    s.set('dot', 0), s.set('i', 0),
    s.repeat(26, [
      s.change('i', 1),
      // dot += obs[i] * stdf[(i + try) % 26]   (lists count from 1 here)
      s.change('dot', s.mul(s.item('obs', s.v('i')), s.item('stdf', s.add(s.mod(s.add(s.sub(s.v('i'), 1), s.v('try')), 26), 1)))),
    ]),
    s.addTo('scores', s.v('dot')),
    s.if(s.eq(s.v('try'), 0), [s.set('best', s.v('dot'))]),
    s.if(s.gt(s.v('dot'), s.v('best')), [s.set('winner', s.v('try')), s.set('best', s.v('dot'))]), // got a new winner!
    s.change('try', 1),
  ]),
]);
const showShiftBody = () => [s.set('src', s.v('secret')), s.set('k', s.v('shift')), s.call('rotate'), s.set('shown', s.v('out')), s.broadcast('turn wheel'), s.broadcastWait('redraw')];
// My Block "show shift": turn the secret by the wheel's shift and redraw (a normal block: it waits for the drawing)
const showShift = () => [s.call('show shift', false)];
s.script(s.define('show shift', false), showShiftBody());
// My Block "new secret": the message (up to 90 characters, in capitals) shifted by key k
const newSecret = () => [s.call('new secret', false)];
const newSecretBody = () => [
  s.set('src', ''), s.set('i', 0),
  s.repeat(s.lengthOf(s.v('text')), [s.change('i', 1), s.if(s.lt(s.v('i'), MAX_LEN + 1), [
    s.set('h', s.indexOf('alphabet', s.letterOf(s.v('i'), s.v('text')))),
    s.ifElse(s.gt(s.v('h'), 0), [s.set('src', s.join(s.v('src'), s.item('alphabet', s.v('h'))))], [s.set('src', s.join(s.v('src'), s.letterOf(s.v('i'), s.v('text'))))]),
  ])]),
  s.call('rotate'), s.set('secret', s.v('out')), s.set('shift', 0), s.set('cracked', 0), s.clear('scores'),
  ...showShift(),
];
s.script(s.define('new secret', false), newSecretBody());
s.script(s.whenFlag(), [
  s.set('busy', 1),
  s.clear('alphabet'), ...ABC.map((l) => s.addTo('alphabet', l)),
  // caesar.c: "adjust frequency table to weight low probs REAL low"
  s.clear('stdf'), ...STDF.map((f) => s.addTo('stdf', s.add(s.mathop('ln', f), s.mathop('ln', 26 / 100)))),
  s.clear('samples'), ...SAMPLES.map((m) => s.addTo('samples', m)),
  s.set('sample', 1), s.set('text', s.item('samples', 1)), s.set('k', 3), // Caesar's own key was 3
  ...newSecret(),
  s.set('busy', 0),
]);
s.script(s.whenKey('space'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.call('crack'), s.set('cracked', 1), s.broadcastWait('redraw'),
    // turn the wheel one step at a time up to the winning shift
    s.repeatUntil(s.eq(s.v('shift'), s.v('winner')), [s.set('shift', s.mod(s.add(s.v('shift'), 1), 26)), ...showShift(), s.wait(0.08)]),
    ...showShift(), s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('right arrow'), [s.if(s.eq(s.v('busy'), 0), [s.set('shift', s.mod(s.add(s.v('shift'), 1), 26)), ...showShift()])]);
s.script(s.whenKey('left arrow'), [s.if(s.eq(s.v('busy'), 0), [s.set('shift', s.mod(s.add(s.v('shift'), 25), 26)), ...showShift()])]);
s.script(s.whenKey('n'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.set('sample', s.add(s.mod(s.v('sample'), SAMPLES.length), 1)), s.set('text', s.item('samples', s.v('sample'))),
    s.set('k', s.rand(1, 25)), ...newSecret(), s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('t'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.ask(`Type a message (up to ${MAX_LEN} characters); it will be hidden with a random shift`),
    s.set('text', s.answer()), s.set('k', s.rand(1, 25)), ...newSecret(), s.set('busy', 0),
  ]),
]);

// ---- Printer: the two texts as typed letters, and the 26 scores as bars ------------------------------------
const pr = p.target();
// type a text, wrapping whole words onto the next row (both texts have the same word lengths, so they line up)
const typeText = (varName, y, prefix) => [
  pr.set('i', 0), pr.set('y0', y), pr.set('col', 0), pr.set('row', 0),
  pr.repeat(pr.lengthOf(pr.v(varName)), [
    pr.change('i', 1), pr.set('c', pr.letterOf(pr.v('i'), pr.v(varName))),
    pr.ifElse(pr.eq(pr.v('c'), ' '), [pr.change('col', 1)], [
      // at the start of a word: measure it, and start a new row if it will not fit
      pr.if(pr.or(pr.eq(pr.v('i'), 1), pr.eq(pr.letterOf(pr.sub(pr.v('i'), 1), pr.v(varName)), ' ')), [
        pr.set('j', pr.v('i')), pr.set('wl', 0),
        pr.repeatUntil(pr.or(pr.gt(pr.v('j'), pr.lengthOf(pr.v(varName))), pr.eq(pr.letterOf(pr.v('j'), pr.v(varName)), ' ')), [pr.change('j', 1), pr.change('wl', 1)]),
        pr.if(pr.and(pr.gt(pr.add(pr.v('col'), pr.v('wl')), PER_ROW), pr.gt(pr.v('col'), 0)), [pr.set('col', 0), pr.change('row', 1)]),
      ]),
      pr.if(pr.or(pr.gt(pr.indexOf('alphabet', pr.v('c')), 0), pr.contains(MARKS.join(''), pr.v('c'))), [
        pr.costumeNumber(pr.join(prefix, pr.v('c'))),
        pr.gotoXY(pr.add(TEXT_X, pr.mul(pr.v('col'), CW)), pr.sub(pr.v('y0'), pr.mul(pr.v('row'), ROW_H))),
        pr.stamp(),
      ]),
      pr.change('col', 1),
    ]),
  ]),
];
pr.script(pr.whenFlag(), [pr.hide()]);
pr.script(pr.whenReceive('redraw'), [pr.call('draw')]);
pr.script(pr.define('draw'), [
  pr.clearPen(),
  ...typeText('secret', SECRET_Y, 'r'),
  ...typeText('shown', SHOWN_Y, 'k'),
  // the 26 scores, scaled between the worst and the best
  pr.if(pr.eq(pr.lengthOf(pr.item('scores', 1)), 0), [pr.stopThis()]),
  pr.set('lo', pr.item('scores', 1)), pr.set('hi', pr.item('scores', 1)), pr.set('i', 0),
  pr.repeat(26, [pr.change('i', 1), pr.if(pr.lt(pr.item('scores', pr.v('i')), pr.v('lo')), [pr.set('lo', pr.item('scores', pr.v('i')))]),
    pr.if(pr.gt(pr.item('scores', pr.v('i')), pr.v('hi')), [pr.set('hi', pr.item('scores', pr.v('i')))])]),
  pr.if(pr.eq(pr.v('hi'), pr.v('lo')), [pr.change('hi', 1)]),
  pr.set('i', 0), pr.penSize(6),
  pr.repeat(26, [
    pr.change('i', 1),
    pr.set('h', pr.add(6, pr.mul(BAR_MAX - 6, pr.div(pr.sub(pr.item('scores', pr.v('i')), pr.v('lo')), pr.sub(pr.v('hi'), pr.v('lo')))))),
    pr.ifElse(pr.eq(pr.sub(pr.v('i'), 1), pr.v('winner')), [pr.penColor('#e0a100')], [
      pr.ifElse(pr.eq(pr.sub(pr.v('i'), 1), pr.v('shift')), [pr.penColor('#c0392b')], [pr.penColor('#8a94a6')]),
    ]),
    pr.penUp(), pr.gotoXY(pr.add(BAR_X, pr.mul(pr.sub(pr.v('i'), 1), BAR_STEP)), BAR_BASE), pr.penDown(),
    pr.gotoXY(pr.add(BAR_X, pr.mul(pr.sub(pr.v('i'), 1), BAR_STEP)), pr.add(BAR_BASE, pr.v('h'))), pr.penUp(),
  ]),
]);

// ---- the cipher wheel: the inner ring turns by the shift -------------------------------------------------------
const outer = p.target();
outer.script(outer.whenFlag(), [outer.show(), outer.setSize(92), outer.gotoXY(WHEEL.x, WHEEL.y)]);
const inner = p.target();
inner.script(inner.whenFlag(), [inner.show(), inner.setSize(92), inner.gotoXY(WHEEL.x, WHEEL.y), inner.front()]);
// the badge in the middle shows the shift and does not turn
const badge = p.target();
badge.script(badge.whenFlag(), [badge.show(), badge.gotoXY(WHEEL.x, WHEEL.y), badge.front()]);
badge.script(badge.whenReceive('turn wheel'), [badge.costumeNumber(badge.add(badge.v('shift'), 1)), badge.front()]);
inner.script(inner.whenReceive('turn wheel'), [
  inner.block('motion_pointindirection', { inputs: { DIRECTION: inner.num(inner.sub(90, inner.mul(inner.v('shift'), 360 / 26))) } }),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const ring = (r, fill, ink, size, rim) => svg(2 * r + 4, 2 * r + 4, `
  <circle cx="${r + 2}" cy="${r + 2}" r="${r}" fill="${fill}" stroke="${rim}" stroke-width="2"/>
  ${ABC.map((l, k) => { const a = (k * 360) / 26; return `<g transform="rotate(${a} ${r + 2} ${r + 2})"><text x="${r + 2}" y="${size + 6}" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="${size}" fill="${ink}">${l}</text><line x1="${r + 2 + Math.sin(Math.PI / 26) * r * 0}" y1="2" x2="${r + 2}" y2="5" stroke="${rim}"/></g>`; }).join('')}`);
const outerArt = svg(188, 188, `
  <circle cx="94" cy="94" r="92" fill="#f3e3bf" stroke="#7a5a2a" stroke-width="3"/>
  <circle cx="94" cy="94" r="66" fill="none" stroke="#b28a4a" stroke-width="1.5"/>
  ${ABC.map((l, k) => { const a = (k * 360) / 26; return `<g transform="rotate(${a} 94 94)"><text x="94" y="22" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="15" fill="#b3261e">${l}</text><line x1="94" y1="2" x2="94" y2="7" stroke="#7a5a2a" transform="rotate(${180 / 26} 94 94)"/></g>`; }).join('')}
  <path d="M94 0 L88 -8 L100 -8 Z" fill="#b3261e"/>`);
const innerArt = svg(136, 136, `
  <circle cx="68" cy="68" r="64" fill="#2e3a4f" stroke="#c8a45a" stroke-width="2.5"/>
  ${ABC.map((l, k) => { const a = (k * 360) / 26; return `<g transform="rotate(${a} 68 68)"><text x="68" y="20" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="13" fill="#f7e7c1">${l}</text></g>`; }).join('')}
  <circle cx="68" cy="68" r="38" fill="#253044" stroke="#c8a45a" stroke-width="1"/>
  <circle cx="68" cy="68" r="8" fill="#c8a45a" stroke="#7a5a2a"/>
  <path d="M68 32 L64 44 L72 44 Z" fill="#c8a45a"/>`);
void ring;
const badgeArt = (k) => svg(48, 48, `<circle cx="24" cy="24" r="22" fill="#f3e3bf" stroke="#7a5a2a" stroke-width="2"/><text x="24" y="17" text-anchor="middle" font-family="Sans Serif" font-size="8" fill="#7a5a2a">SHIFT</text><text x="24" y="37" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="18" fill="#2e3a4f">${k}</text>`);
const glyph = (ch, ink) => svg(16, 20, `<text x="8" y="16" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="16" fill="${ink}">${ch.replace('&', '&amp;').replace("'", '&#39;')}</text>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b2f2a"/><stop offset="1" stop-color="#231b18"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <rect x="14" y="8" width="452" height="80" rx="6" fill="#f6ecd4" stroke="#c9b48a" stroke-width="2"/>
  <text x="26" y="22" font-family="Sans Serif" font-size="9" fill="#b3261e" letter-spacing="2">SECRET</text>
  <rect x="14" y="94" width="452" height="80" rx="6" fill="#fffaf0" stroke="#c9b48a" stroke-width="2"/>
  <text x="26" y="108" font-family="Sans Serif" font-size="9" fill="#555" letter-spacing="2">TURNED BY THE WHEEL</text>
  <rect x="198" y="182" width="270" height="172" rx="8" fill="#1d1714" stroke="#5a4636" stroke-width="2"/>
  <text x="210" y="198" font-family="Sans Serif" font-size="9" fill="#c9b48a" letter-spacing="1.5">HOW MUCH EACH SHIFT LOOKS LIKE ENGLISH</text>
  <line x1="208" y1="331" x2="460" y2="331" stroke="#5a4636"/>
  ${[0, 5, 10, 15, 20, 25].map((k) => `<text x="${212 + k * 9.6}" y="345" text-anchor="middle" font-family="Sans Serif" font-size="8" fill="#8a7a66">${k}</text>`).join('')}`);
const { bytes } = await p.write(`${HERE}caesar.sb3`, {
  stage: { builder: s, costumes: [p.costume('desk', backdrop, 240, 180)] },
  sprites: [
    { name: 'Outer ring', builder: outer, costumes: [p.costume('outer', outerArt, 94, 94)] },
    { name: 'Inner ring', builder: inner, costumes: [p.costume('inner', innerArt, 68, 68)], rotationStyle: 'all around' },
    { name: 'Badge', builder: badge, costumes: Array.from({ length: 26 }, (_, k) => p.costume('shift ' + k, badgeArt(k), 24, 24)) },
    { name: 'Printer', builder: pr, visible: false, costumes: [...[...ABC, ...MARKS].map((c) => p.costume('r' + c, glyph(c, '#b3261e'), 8, 10)), ...[...ABC, ...MARKS].map((c) => p.costume('k' + c, glyph(c, '#1f2633'), 8, 10))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (caesar/make-sb3.mjs)',
});
console.log(`caesar.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Printer ${Object.keys(pr.blocks).length}`);
