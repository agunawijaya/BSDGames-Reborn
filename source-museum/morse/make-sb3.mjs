// Builds morse.sb3: BSD morse(6) sends text as dits and daws, and with -d it reads morse back. Sending is a
// table lookup (the letter tells you where its code is); reading back is a search (decode() compares the
// code with every entry until one matches, or prints 'x' for line noise).
//
//   node morse/make-sb3.mjs        -> morse/morse.sb3 (+ morse.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// morse.c's tables, in decode()'s search order: the ten digits first, then A to Z
const DIGITS = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'];
const ALPH = ['.-', '-...', '-.-.', '-..', '.', '..-.', '--.', '....', '..', '.---', '-.-', '.-..', '--', '-.', '---', '.--.',
  '--.-', '.-.', '...', '-', '..-', '...-', '.--', '-..-', '-.--', '--..'];
const LETTERS = [...'0123456789', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const CODES = [...DIGITS, ...ALPH];
const SYM_Y = 88, LETTER_Y = 64, ROW_DROP = 44, LEFT = -222, RIGHT_EDGE = 232; // two rows of tape
const DOT_W = 10, DASH_W = 26, GAP = 6, LETTER_GAP = 14, WORD_GAP = 26, THRESHOLD = 0.22, SILENCE = 0.8;

const p = createProject();
p.globals('unit', 'code', 'tape', 'signal', 'comparisons', 'i', 'found', 'letter', 'sym', 'msg', 'k', 'c', 'x', 'xs',
  'last', 't0', 'held', 'holding', 'busy', 'row', 'need', 'n');
p.lists('letters', 'codes');
p.broadcasts('new tape', 'send', 'press', 'key symbol', 'add symbol', 'lamp on', 'lamp off');

// ---- Stage: the tables and the keys ----------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('unit', 0.08), s.set('holding', 0),
  s.clear('letters'), ...LETTERS.map((l) => s.addTo('letters', l)),
  s.clear('codes'), ...CODES.map((c) => s.addTo('codes', c)),
  s.set('tape', ''), s.set('signal', ''), s.set('code', ''), s.set('comparisons', 0),
  s.broadcastWait('new tape'), s.set('busy', 0),
]);
s.script(s.whenKey('t'), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('code'), '')), [
    s.set('busy', 1), s.ask('Type a message to send'), s.set('msg', s.answer()), s.broadcastWait('send'), s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('c'), [
  s.if(s.eq(s.v('busy'), 0), [s.set('tape', ''), s.set('signal', ''), s.set('code', ''), s.broadcastWait('new tape')]),
]);

// ---- Key: the telegraph key. Hold space (short = dit, long = daw), or use the arrows ---------------------
const key = p.target();
key.script(key.whenFlag(), [key.show(), key.gotoXY(-128, -118), key.costume('up')]);
key.script(key.whenKey('space'), [
  key.if(key.eq(key.v('busy'), 0), [
    key.set('holding', 1), key.set('t0', key.timer()), key.costume('down'), key.broadcast('lamp on'),
    key.repeatUntil(key.not(key.keyPressed('space')), [key.wait(0)]),
    key.set('held', key.sub(key.timer(), key.v('t0'))),
    key.costume('up'), key.broadcast('lamp off'),
    key.ifElse(key.lt(key.v('held'), THRESHOLD), [key.set('sym', '.')], [key.set('sym', '-')]),
    key.broadcastWait('add symbol'), key.set('holding', 0),
  ]),
]);
key.script(key.whenKey('left arrow'), [key.if(key.eq(key.v('busy'), 0), [key.set('sym', '.'), key.broadcastWait('key symbol')])]);
key.script(key.whenKey('right arrow'), [key.if(key.eq(key.v('busy'), 0), [key.set('sym', '-'), key.broadcastWait('key symbol')])]);
key.script(key.whenReceive('key symbol'), [key.set('holding', 1), key.broadcastWait('press'), key.broadcastWait('add symbol'), key.set('holding', 0)]);
// one signal: key down and a tone for 1 unit (dit) or 3 units (daw)
key.script(key.whenReceive('press'), [
  key.costume('down'), key.broadcast('lamp on'),
  key.ifElse(key.eq(key.v('sym'), '.'), [key.playNote(76, key.v('unit'))], [key.playNote(76, key.mul(3, key.v('unit')))]),
  key.costume('up'), key.broadcast('lamp off'),
]);

// ---- Lamp: the sounder lamp flashes with every signal -------------------------------------------------------
const lamp = p.target();
lamp.script(lamp.whenFlag(), [lamp.show(), lamp.gotoXY(150, -104), lamp.costume('off'), lamp.setTempo(60)]);
lamp.script(lamp.whenReceive('lamp on'), [lamp.costume('on')]);
lamp.script(lamp.whenReceive('lamp off'), [lamp.costume('off')]);

// ---- Tape: prints the signals and does the decoding ---------------------------------------------------------
const t = p.target();
const stampSymbol = () => [
  t.ifElse(t.eq(t.v('sym'), '.'), [t.costume('dot'), t.gotoXY(t.add(t.v('x'), DOT_W / 2), t.sub(SYM_Y, t.mul(t.v('row'), ROW_DROP))), t.stamp(), t.change('x', DOT_W + GAP)],
    [t.costume('dash'), t.gotoXY(t.add(t.v('x'), DASH_W / 2), t.sub(SYM_Y, t.mul(t.v('row'), ROW_DROP))), t.stamp(), t.change('x', DASH_W + GAP)]),
];
// the letter goes under the middle of its own dits and daws
const stampLetter = () => [
  t.costumeNumber(t.join('L', t.v('letter'))),
  t.gotoXY(t.div(t.add(t.v('xs'), t.sub(t.v('x'), GAP)), 2), t.sub(LETTER_Y, t.mul(t.v('row'), ROW_DROP))), t.stamp(),
  t.set('tape', t.join(t.v('tape'), t.v('letter'))), t.set('signal', t.join(t.v('signal'), t.join(t.v('code'), ' '))),
  t.set('code', ''), t.change('x', LETTER_GAP), t.set('xs', t.v('x')),
];
// My Block "make room": if the next "need" pixels do not fit, go on in the second row, or start a fresh tape
t.script(t.define('make room'), [
  t.if(t.gt(t.add(t.v('x'), t.v('need')), RIGHT_EDGE), [t.ifElse(t.eq(t.v('row'), 0), [t.set('row', 1), t.set('x', LEFT), t.set('xs', LEFT)], [t.broadcastWait('new tape')])]),
]);
t.script(t.whenReceive('new tape'), [t.clearPen(), t.set('row', 0), t.set('x', LEFT), t.set('xs', LEFT)]);
t.script(t.whenFlag(), [
  t.hide(),
  // a letter is finished when the key has been quiet for a moment
  t.forever([
    t.if(t.and(t.and(t.not(t.eq(t.v('code'), '')), t.eq(t.v('busy'), 0)), t.and(t.eq(t.v('holding'), 0), t.gt(t.sub(t.timer(), t.v('last')), SILENCE))), [
      t.call('decode'),
    ]),
  ]),
]);
t.script(t.whenReceive('add symbol'), [
  t.ifElse(t.eq(t.v('sym'), '.'), [t.set('need', DOT_W)], [t.set('need', DASH_W)]), t.call('make room'),
  t.set('code', t.join(t.v('code'), t.v('sym'))), ...stampSymbol(), t.set('last', t.timer()),
]);
// morse.c decode(): compare the code with every entry, in order, until one matches
t.script(t.define('decode'), [
  t.set('i', 0), t.set('found', 0), t.set('comparisons', 0),
  t.repeatUntil(t.or(t.eq(t.v('found'), 1), t.eq(t.v('i'), CODES.length)), [
    t.change('i', 1), t.change('comparisons', 1),
    t.if(t.eq(t.item('codes', t.v('i')), t.v('code')), [t.set('found', 1)]),
  ]),
  t.ifElse(t.eq(t.v('found'), 1), [t.set('letter', t.item('letters', t.v('i')))], [t.set('letter', 'x')]), // 'x' = line noise
  ...stampLetter(),
]);
// morse.c morse() and show(): look the letter up and send its code, one signal at a time
t.script(t.whenReceive('send'), [
  t.set('k', 0),
  t.repeat(t.lengthOf(t.v('msg')), [
    t.change('k', 1), t.set('c', t.letterOf(t.v('k'), t.v('msg'))),
    t.ifElse(t.eq(t.v('c'), ' '), [
      t.set('tape', t.join(t.v('tape'), ' ')), t.set('signal', t.join(t.v('signal'), '/ ')),
      t.change('x', WORD_GAP), t.set('xs', t.v('x')), t.wait(t.mul(4, t.v('unit'))),
    ], [
      t.set('i', t.indexOf('letters', t.v('c'))),
      t.if(t.gt(t.v('i'), 0), [
        t.set('code', t.item('codes', t.v('i'))), t.set('letter', t.item('letters', t.v('i'))),
        // measure the whole code first, so a letter is never split between two rows
        t.set('need', 0), t.set('n', 0),
        t.repeat(t.lengthOf(t.v('code')), [t.change('n', 1), t.ifElse(t.eq(t.letterOf(t.v('n'), t.v('code')), '.'), [t.change('need', DOT_W + GAP)], [t.change('need', DASH_W + GAP)])]),
        t.call('make room'),
        t.set('found', 0),
        t.repeat(t.lengthOf(t.v('code')), [
          t.change('found', 1), t.set('sym', t.letterOf(t.v('found'), t.v('code'))),
          ...stampSymbol(), t.broadcastWait('press'), t.wait(t.v('unit')),
        ]),
        ...stampLetter(), t.wait(t.mul(2, t.v('unit'))),
      ]),
    ]),
  ]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const backdrop = svg(480, 360, `
  <defs>
    <pattern id="paper" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#2f4a3e"/><path d="M0 12 H24" stroke="#34524a" stroke-width="10"/></pattern>
    <linearGradient id="desk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7b4a28"/><stop offset="1" stop-color="#4d2d17"/></linearGradient>
    <linearGradient id="strip" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fbf3dc"/><stop offset="1" stop-color="#eadfbf"/></linearGradient>
  </defs>
  <rect width="480" height="360" fill="url(#paper)"/>
  <rect x="0" y="186" width="480" height="8" fill="#5a3b22"/><rect x="0" y="194" width="480" height="40" fill="#3b2a1c"/>
  ${Array.from({ length: 9 }, (_, k) => `<rect x="${k * 56 + 6}" y="198" width="46" height="32" rx="3" fill="none" stroke="#2b1e14" stroke-width="2"/>`).join('')}
  <rect x="0" y="234" width="480" height="126" fill="url(#desk)"/><rect x="0" y="234" width="480" height="5" fill="#9a6538"/>
  ${[0, 1, 2, 3, 4].map((k) => `<path d="M${k * 110 - 30} 270 q 50 -8 110 3" stroke="#5e381c" stroke-width="1.5" fill="none" opacity="0.7"/>`).join('')}
  <rect x="366" y="14" width="100" height="24" rx="4" fill="#b8862e" stroke="#7a561a" stroke-width="2"/>
  <text x="416" y="31" text-anchor="middle" font-family="Serif" font-size="13" fill="#3a2608">MORSE · 1988</text>
  <rect x="0" y="52" width="480" height="122" fill="#000" opacity="0.18" transform="translate(0 4)"/>
  <rect x="0" y="50" width="480" height="122" fill="url(#strip)"/>
  ${Array.from({ length: 40 }, (_, k) => `<circle cx="${k * 12 + 6}" cy="57" r="2" fill="#cfc39f"/>`).join('')}
  <line x1="0" y1="172" x2="480" y2="172" stroke="#d3c59c" stroke-width="1"/><line x1="8" y1="128" x2="472" y2="128" stroke="#e2d6b0" stroke-width="1" stroke-dasharray="3 5"/>`);
const keyArt = (down) => svg(170, 80, `
  <rect x="6" y="48" width="158" height="26" rx="6" fill="#6b3f1f" stroke="#3d220f" stroke-width="2"/>
  <path d="M12 58 q 70 -6 150 2" stroke="#8a5530" stroke-width="2" fill="none"/><path d="M14 66 q 60 5 146 -1" stroke="#552f15" stroke-width="1.5" fill="none"/>
  <rect x="96" y="30" width="14" height="20" rx="2" fill="#c9962f" stroke="#7a561a" stroke-width="1.5"/>
  <circle cx="103" cy="32" r="6" fill="#e0b24a" stroke="#7a561a" stroke-width="1.5"/>
  <rect x="26" y="40" width="10" height="10" rx="2" fill="#c9962f" stroke="#7a561a"/>
  <rect x="148" y="38" width="10" height="12" rx="2" fill="#c9962f" stroke="#7a561a"/>
  <g transform="rotate(${down ? 0 : -7} 103 32)">
    <rect x="24" y="28" width="132" height="8" rx="3" fill="#3b3f46" stroke="#1d2024" stroke-width="1.5"/>
    <rect x="28" y="29" width="120" height="2" fill="#6c727c"/>
    <ellipse cx="30" cy="${down ? 24 : 24}" rx="16" ry="7" fill="#1a1a1a"/>
    <ellipse cx="30" cy="22" rx="16" ry="6" fill="#2d2d2d"/><ellipse cx="26" cy="20" rx="6" ry="2" fill="#555" opacity="0.8"/>
    <rect x="27" y="26" width="6" height="4" fill="#1a1a1a"/>
  </g>`);
const lampArt = (on) => svg(80, 96, `
  ${on ? '<circle cx="40" cy="34" r="34" fill="#ffd76a" opacity="0.35"/><circle cx="40" cy="34" r="24" fill="#ffe9a3" opacity="0.5"/>' : ''}
  <path d="M26 50 Q 18 34 24 22 Q 32 8 40 8 Q 48 8 56 22 Q 62 34 54 50 Z" fill="${on ? '#fff3b8' : '#d7dde0'}" stroke="${on ? '#e0a800' : '#8d979c'}" stroke-width="2" opacity="${on ? 1 : 0.9}"/>
  <path d="M34 48 L36 30 L40 36 L44 30 L46 48" stroke="${on ? '#ff8a00' : '#6f787d'}" stroke-width="1.5" fill="none"/>
  <path d="M30 20 Q 34 14 38 14" stroke="#ffffff" stroke-width="2" fill="none" opacity="0.7"/>
  <rect x="26" y="50" width="28" height="8" fill="#b8862e" stroke="#7a561a"/><rect x="28" y="58" width="24" height="6" fill="#a47727" stroke="#7a561a"/>
  <rect x="12" y="64" width="56" height="28" rx="5" fill="#5a3b22" stroke="#2f1d10" stroke-width="2"/>
  <text x="40" y="83" text-anchor="middle" font-family="Sans Serif" font-size="9" fill="#e6c58a">SOUNDER</text>`);
const dot = svg(12, 12, '<circle cx="6" cy="6" r="4.5" fill="#1d2433"/>');
const dash = svg(28, 12, '<rect x="1" y="2.5" width="26" height="7" rx="3.5" fill="#1d2433"/>');
const glyph = (ch) => svg(20, 24, `<text x="10" y="18" text-anchor="middle" font-family="Sans Serif" font-size="17" font-weight="bold" fill="${ch === 'x' ? '#b33a3a' : '#5a3a12'}">${ch}</text>`);
const { bytes } = await p.write(`${HERE}morse.sb3`, {
  stage: { builder: s, costumes: [p.costume('telegraph office', backdrop, 240, 180)] },
  sprites: [
    { name: 'Key', builder: key, costumes: [p.costume('up', keyArt(false), 85, 40), p.costume('down', keyArt(true), 85, 40)] },
    { name: 'Lamp', builder: lamp, costumes: [p.costume('off', lampArt(false), 40, 48), p.costume('on', lampArt(true), 40, 48)] },
    { name: 'Tape', builder: t, visible: false, costumes: [p.costume('dot', dot, 6, 6), p.costume('dash', dash, 14, 6), ...[...LETTERS, 'x'].map((ch) => p.costume('L' + ch, glyph(ch), 10, 12))] },
  ],
  monitors: ['tape', 'comparisons'],
  extensions: ['pen', 'music'],
  agent: 'BSDGames source museum (morse/make-sb3.mjs)',
});
console.log(`morse.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Key ${Object.keys(key.blocks).length}, Tape ${Object.keys(t.blocks).length}`);
