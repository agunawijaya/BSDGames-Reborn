// Builds ppt.sb3: BSD ppt(6) punches text onto paper tape. Every character is a number (its ASCII code), and
// every number is eight holes: hole or no hole for 128, 64, 32, 16, 8, 4, 2 and 1. putppt() tests each bit
// with c & (1 << i); getppt() turns holes back into the number.
//
//   node ppt/make-sb3.mjs        -> ppt/ppt.sb3 (+ ppt.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const PRINTABLE = Array.from({ length: 95 }, (_, k) => String.fromCharCode(32 + k)); // codes 32..126
const MAX_COLS = 24, COL_X = -211, COL_W = 18, GLYPH_Y = 46;
const ROW_Y = { 7: 158, 6: 147, 5: 136, 4: 125, 3: 114, 2: 92, 1: 81, 0: 70 }, FEED_Y = 103;
const BOX_X = -74, BOX_W = 38, BOX_Y = -62, WEIGHTS = [128, 64, 32, 16, 8, 4, 2, 1];

const p = createProject();
p.globals('message', 'code', 'char', 'built', 'k', 'c', 'i', 'bit', 'col', 'busy', 'text', 'tx', 'ty', 'j', 'sum', 'cx', 'light');
p.lists('codes');
p.broadcasts('punch message', 'redraw', 'thunk');
// item i + 1 of powers is 1 << i (2 to the power i), the value of hole i
p.listValues('powers', [1, 2, 4, 8, 16, 32, 64, 128]);

// ---- Stage: keys and clicks ----------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.clear('codes'), s.set('built', 0), s.set('code', 0), s.set('message', 'Hello, BSD!'), s.broadcastWait('punch message'), s.set('busy', 0)]);
s.script(s.whenKey('t'), [
  s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.ask(`Type something to punch (up to ${MAX_COLS} characters)`), s.set('message', s.answer()), s.broadcastWait('punch message'), s.set('busy', 0)]),
]);
s.script(s.whenKey('c'), [s.if(s.eq(s.v('busy'), 0), [s.clear('codes'), s.broadcastWait('redraw')])]);
// p: punch the character built with the eight switches
s.script(s.whenKey('p'), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.and(s.gt(s.v('built'), 31), s.lt(s.v('built'), 127))), [
    s.if(s.not(s.lt(s.len('codes'), MAX_COLS)), [s.clear('codes')]),
    s.addTo('codes', s.v('built')), s.set('code', s.v('built')), s.broadcastWait('redraw'),
  ]),
]);
// clicking one of the eight switches flips that bit of "built"
s.script(s.whenStageClicked(), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.and(s.gt(s.mouseY(), BOX_Y - 18), s.lt(s.mouseY(), BOX_Y + 18))), [
    s.set('j', s.mathop('floor', s.div(s.sub(s.mouseX(), BOX_X - BOX_W / 2), BOX_W))),
    s.if(s.and(s.gt(s.v('j'), -1), s.lt(s.v('j'), 8)), [
      s.set('bit', s.item('powers', s.sub(8, s.v('j')))), // switch j (0 = left) is worth 2 to the power (7 - j)
      s.ifElse(s.eq(s.mod(s.mathop('floor', s.div(s.v('built'), s.v('bit'))), 2), 1), [s.change('built', s.sub(0, s.v('bit')))], [s.change('built', s.v('bit'))]),
      s.set('code', s.v('built')), s.broadcastWait('redraw'),
    ]),
  ]),
]);

// ---- Punch: the tape, the letters and the panel, all stamped -------------------------------------------------
const u = p.target();
const costumeNumber = () => u.block('looks_costumenumbername', { fields: { NUMBER_NAME: ['number', null] } });
// My Block "code of c": Scratch has no ASCII, but costume names ARE case sensitive. Costume 1 is the space,
// costume 2 is "!", ... so switching to the costume named c tells us c's code
u.script(u.define('code of c'), [
  u.costumeNumber(1),
  u.ifElse(u.eq(u.v('c'), ' '), [u.set('code', 32)], [
    u.costumeNumber(u.v('c')),
    u.ifElse(u.eq(costumeNumber(), 1), [u.set('code', 0)], [u.set('code', u.add(costumeNumber(), 31))]),
  ]),
]);
// My Block "stamp text": the characters of "text" from (tx, ty), each one its own costume
u.script(u.define('stamp text'), [
  u.set('j', 0),
  u.block('looks_seteffectto', { inputs: { VALUE: u.num(u.mul(u.v('light'), 88)) }, fields: { EFFECT: ['BRIGHTNESS', null] } }), // light = 1: pale text on the dark panel
  u.repeat(u.lengthOf(u.v('text')), [
    u.change('j', 1),
    u.if(u.not(u.eq(u.letterOf(u.v('j'), u.v('text')), ' ')), [u.costumeNumber(u.letterOf(u.v('j'), u.v('text'))), u.gotoXY(u.v('tx'), u.v('ty')), u.stamp()]),
    u.change('tx', 11),
  ]),
  u.clearEffects(),
]);
const powerOf2 = (iVar) => u.item('powers', u.add(u.v(iVar), 1));
// My Block "draw": the whole tape from the list of codes, then the explanation of "code"
u.script(u.define('draw'), [
  u.clearPen(), u.setSize(100),
  u.set('col', 0),
  u.repeat(u.len('codes'), [
    u.change('col', 1), u.set('cx', u.add(COL_X, u.mul(u.sub(u.v('col'), 1), COL_W))),
    u.set('i', 8),
    // ppt.c putppt(): for (i = 7; i >= 0; i--) if (c & (1 << i)) punch a hole
    u.repeat(8, [
      u.change('i', -1),
      u.if(u.eq(u.mod(u.mathop('floor', u.div(u.item('codes', u.v('col')), powerOf2('i'))), 2), 1), [
        u.costume('hole'),
        // holes 7..3 sit above the small feed hole, holes 2..0 below it
        u.ifElse(u.gt(u.v('i'), 2), [u.gotoXY(u.v('cx'), u.add(ROW_Y[3], u.mul(u.sub(u.v('i'), 3), 11)))], [u.gotoXY(u.v('cx'), u.add(ROW_Y[0], u.mul(u.v('i'), 11)))]),
        u.stamp(),
      ]),
    ]),
    u.costume('feed'), u.gotoXY(u.v('cx'), FEED_Y), u.stamp(),
    u.if(u.gt(u.item('codes', u.v('col')), 32), [u.costumeNumber(u.sub(u.item('codes', u.v('col')), 31)), u.gotoXY(u.v('cx'), GLYPH_Y), u.stamp()]),
  ]),
  // the panel: the eight switches with their weights, the character, and the sum
  u.set('i', 8), u.set('sum', ''), u.set('light', 1),
  u.repeat(8, [
    u.change('i', -1), u.set('cx', u.add(BOX_X, u.mul(u.sub(7, u.v('i')), BOX_W))),
    u.set('bit', powerOf2('i')),
    u.set('text', u.v('bit')), u.set('tx', u.sub(u.v('cx'), u.mul(u.sub(u.lengthOf(u.v('text')), 1), 5.5))), u.set('ty', BOX_Y + 28), u.call('stamp text'),
    u.ifElse(u.eq(u.mod(u.mathop('floor', u.div(u.v('code'), u.v('bit'))), 2), 1), [
      u.costume('switch on'), u.gotoXY(u.v('cx'), BOX_Y), u.stamp(),
      u.ifElse(u.eq(u.v('sum'), ''), [u.set('sum', u.v('bit'))], [u.set('sum', u.join(u.v('sum'), u.join(' + ', u.v('bit'))))]),
    ], [u.costume('switch off'), u.gotoXY(u.v('cx'), BOX_Y), u.stamp()]),
  ]),
  u.ifElse(u.and(u.gt(u.v('code'), 31), u.lt(u.v('code'), 127)), [
    u.costumeNumber(u.sub(u.v('code'), 31)), u.set('char', u.block('looks_costumenumbername', { fields: { NUMBER_NAME: ['name', null] } })),
    u.if(u.eq(u.v('code'), 32), [u.set('char', 'space')]),
    u.if(u.gt(u.v('code'), 32), [u.setSize(320), u.gotoXY(-176, -112), u.stamp(), u.setSize(100)]),
  ], [u.set('char', '?')]),
  u.if(u.eq(u.v('sum'), ''), [u.set('sum', '0')]),
  u.set('text', u.join(u.v('code'), u.join(' = ', u.v('sum')))), u.set('tx', -112), u.set('ty', -118), u.call('stamp text'),
]);
u.script(u.whenFlag(), [u.hide()]);
u.script(u.whenReceive('redraw'), [u.call('draw')]);
u.script(u.whenReceive('punch message'), [
  u.clear('codes'), u.set('k', 0),
  u.repeat(u.lengthOf(u.v('message')), [
    u.change('k', 1), u.set('c', u.letterOf(u.v('k'), u.v('message'))), u.call('code of c'),
    u.if(u.and(u.gt(u.v('code'), 0), u.lt(u.len('codes'), MAX_COLS)), [
      u.addTo('codes', u.v('code')), u.set('built', u.v('code')), u.call('draw'), u.broadcast('thunk'), u.wait(0.3),
    ]),
  ]),
]);

// ---- Punch head: moves along the tape ---------------------------------------------------------------------------
const head = p.target();
head.script(head.whenFlag(), [head.show(), head.gotoXY(COL_X, 114)]);
head.script(head.whenReceive('thunk'), [
  head.gotoXY(head.add(COL_X, head.mul(head.sub(head.len('codes'), 1), COL_W)), 114), head.costume('down'), head.front(), head.wait(0.08), head.costume('up'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const glyph = (ch) => svg(16, 20, ch === ' ' ? '' : `<text x="8" y="16" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="15" fill="#1f2a44">${ch.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')}</text>`);
const hole = svg(10, 10, '<circle cx="5" cy="5" r="3.8" fill="#2a1f14"/><circle cx="4.2" cy="4.2" r="1.2" fill="#5a4630"/>');
const feed = svg(6, 6, '<circle cx="3" cy="3" r="1.6" fill="#3d3124"/>');
const sw = (on) => svg(34, 34, `<rect x="1" y="1" width="32" height="32" rx="6" fill="${on ? '#ffd166' : '#2d3b55'}" stroke="${on ? '#c98b00' : '#46597d'}" stroke-width="2"/>
  <text x="17" y="24" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="18" fill="${on ? '#3a2a00' : '#8ea3c7'}">${on ? 1 : 0}</text>`);
const headArt = (down) => svg(30, 120, `
  <rect x="3" y="0" width="24" height="${down ? 40 : 30}" rx="3" fill="#8d99ae" stroke="#4a5568" stroke-width="1.5"/>
  <rect x="6" y="4" width="18" height="6" rx="2" fill="#cbd5e0"/>
  <rect x="9" y="${down ? 40 : 30}" width="12" height="80" fill="#a0aec0" opacity="0.35"/>`);
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#25324a"/><stop offset="1" stop-color="#151d2c"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <rect x="0" y="16" width="480" height="104" fill="#000" opacity="0.25" transform="translate(0 3)"/>
  <rect x="0" y="14" width="480" height="104" fill="#f3e6c4"/>
  <rect x="0" y="14" width="480" height="4" fill="#e3d2a6"/><rect x="0" y="114" width="480" height="4" fill="#e3d2a6"/>
  <rect x="0" y="123" width="480" height="22" rx="3" fill="#efe3c2"/>
  <rect x="96" y="188" width="374" height="160" rx="10" fill="#1a2336" stroke="#33425f" stroke-width="2"/>
  <text x="110" y="206" font-family="Sans Serif" font-size="9" fill="#8ea3c7" letter-spacing="1.5">CLICK A SWITCH TO FLIP ITS BIT · P PUNCHES IT</text>
  <rect x="10" y="188" width="78" height="160" rx="10" fill="#f3e6c4" stroke="#c9b48a" stroke-width="2"/>
  <text x="49" y="336" text-anchor="middle" font-family="Sans Serif" font-size="9" fill="#8a7a56" letter-spacing="1">CHARACTER</text>`);
const { bytes } = await p.write(`${HERE}ppt.sb3`, {
  stage: { builder: s, costumes: [p.costume('tape room', backdrop, 240, 180)] },
  sprites: [
    { name: 'Head', builder: head, costumes: [p.costume('up', headArt(false), 15, 100), p.costume('down', headArt(true), 15, 100)] },
    {
      name: 'Punch', builder: u, visible: false, costumes: [
        ...PRINTABLE.map((ch) => p.costume(ch === ' ' ? 'space' : ch, glyph(ch), 8, 10)),
        p.costume('hole', hole, 5, 5), p.costume('feed', feed, 3, 3), p.costume('switch off', sw(false), 17, 17), p.costume('switch on', sw(true), 17, 17),
      ],
    },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (ppt/make-sb3.mjs)',
});
console.log(`ppt.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Punch ${Object.keys(u.blocks).length}`);
