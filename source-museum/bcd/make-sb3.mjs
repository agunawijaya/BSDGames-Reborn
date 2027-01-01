// Builds bcd.sb3: BSD bcd(6) prints text as an IBM punch card. Its table holes[] gives each character a 12-bit
// pattern, one bit per row of the card (rows 12, 11, 0, 1 ... 9). A letter is two holes: a "zone" (12, 11 or 0)
// plus a digit (1 to 9). The table is read straight out of bcd.c at build time.
//
//   node bcd/make-sb3.mjs        -> bcd/bcd.sb3 (+ bcd.project.json to read)
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const source = readFileSync(fileURLToPath(new URL('../../BSDGames-master/bcd/bcd.c', import.meta.url)), 'utf8');
export const HOLES = source.slice(source.indexOf('holes[256]')).split('{')[1].split('};')[0]
  .split(/[,\s]+/).filter(Boolean).map((h) => parseInt(h, 16));
// after bcd.c's toupper(), only codes 32..95 ever reach the table
export const CHARS = Array.from({ length: 64 }, (_, k) => String.fromCharCode(32 + k));
const COLUMNS = 48, COL_X = -212, COL_W = 9, TOP_ROW_Y = 136, ROW_H = 12, TEXT_Y = 153;
const ROW_NAMES = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9']; // card rows, top to bottom

const p = createProject();
p.globals('line', 'k', 'c', 'pattern', 'row', 'bit', 'selected', 'rows', 'busy', 'text', 'tx', 'ty', 'j', 'x', 'big', 'hex');
p.lists('chars', 'holes', 'cols', 'row names');
p.broadcasts('punch', 'redraw');
p.listValues('chars', CHARS.map((c) => (c === ' ' ? 'space' : c)));
p.listValues('holes', CHARS.map((c) => HOLES[c.charCodeAt(0)]));
p.listValues('row names', ROW_NAMES);
// item b + 1 of powers is 2 to the power b: the value of bit b
p.listValues('powers', [1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048]);

// ---- Stage: keys and clicks -----------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('line', 'HELLO FROM 1989: ZONE + DIGIT = LETTER'), s.set('selected', 1), s.broadcastWait('punch'), s.set('busy', 0)]);
s.script(s.whenKey('t'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.ask(`Type one card's worth (up to ${COLUMNS} characters)`), s.set('line', s.answer()), s.set('selected', 1), s.broadcastWait('punch'), s.set('busy', 0)])]);
s.script(s.whenKey('right arrow'), [s.if(s.lt(s.v('selected'), s.len('cols')), [s.change('selected', 1), s.broadcastWait('redraw')])]);
s.script(s.whenKey('left arrow'), [s.if(s.gt(s.v('selected'), 1), [s.change('selected', -1), s.broadcastWait('redraw')])]);
s.script(s.whenStageClicked(), [
  s.if(s.and(s.eq(s.v('busy'), 0), s.and(s.gt(s.mouseY(), -8), s.lt(s.mouseY(), 162))), [
    s.set('j', s.add(s.round(s.div(s.sub(s.mouseX(), COL_X), COL_W)), 1)),
    s.if(s.and(s.gt(s.v('j'), 0), s.not(s.gt(s.v('j'), s.len('cols')))), [s.set('selected', s.v('j')), s.broadcastWait('redraw')]),
  ]),
]);

// ---- Puncher ----------------------------------------------------------------------------------------------------
const u = p.target();
// "is bit b of pattern set?" = is (pattern div 2^b) odd.  Row r (0 = the 12 row) is bit 11 - r, as in bcd.c
const bitSet = (rowVar) => u.eq(u.mod(u.mathop('floor', u.div(u.v('pattern'), u.item('powers', u.sub(12, u.v(rowVar))))), 2), 1);
u.script(u.define('stamp text'), [
  u.set('j', 0),
  u.block('looks_seteffectto', { inputs: { VALUE: u.num(88) }, fields: { EFFECT: ['BRIGHTNESS', null] } }), // pale text on the dark panel
  u.repeat(u.lengthOf(u.v('text')), [
    u.change('j', 1),
    u.if(u.not(u.eq(u.letterOf(u.v('j'), u.v('text')), ' ')), [u.costumeNumber(u.letterOf(u.v('j'), u.v('text'))), u.gotoXY(u.v('tx'), u.v('ty')), u.stamp()]),
    u.change('tx', u.mul(u.v('big'), 0.09)),
  ]),
  u.clearEffects(),
]);
u.script(u.define('draw'), [
  u.clearPen(), u.setSize(100), u.set('big', 100),
  u.set('k', 0),
  u.repeat(u.len('cols'), [
    u.change('k', 1), u.set('pattern', u.item('cols', u.v('k'))), u.set('x', u.add(COL_X, u.mul(u.sub(u.v('k'), 1), COL_W))),
    // the character printed along the top edge (none if it has no holes)
    u.if(u.gt(u.v('pattern'), 0), [u.set('c', u.letterOf(u.v('k'), u.v('line'))), u.if(u.not(u.eq(u.v('c'), ' ')), [u.costumeNumber(u.v('c')), u.gotoXY(u.v('x'), TEXT_Y), u.stamp()])]),
    // bcd.c: for (row = 0; row <= 11; ++row) if (bit(holes[c], 11 - row)) punch
    u.set('row', 0),
    u.repeat(12, [
      u.if(bitSet('row'), [u.costume('hole'), u.gotoXY(u.v('x'), u.sub(TOP_ROW_Y, u.mul(u.v('row'), ROW_H))), u.stamp()]),
      u.change('row', 1),
    ]),
  ]),
  // the selected column: a frame round it, and what its holes mean
  u.if(u.gt(u.len('cols'), 0), [
    u.costume('frame'), u.gotoXY(u.add(COL_X, u.mul(u.sub(u.v('selected'), 1), COL_W)), 72), u.stamp(),
    u.set('pattern', u.item('cols', u.v('selected'))), u.set('c', u.letterOf(u.v('selected'), u.v('line'))),
    u.set('rows', ''), u.set('row', 0),
    u.repeat(12, [
      u.if(bitSet('row'), [u.ifElse(u.eq(u.v('rows'), ''), [u.set('rows', u.item('row names', u.add(u.v('row'), 1)))], [u.set('rows', u.join(u.v('rows'), u.join(' + ', u.item('row names', u.add(u.v('row'), 1)))))])]),
      u.change('row', 1),
    ]),
    u.if(u.eq(u.v('rows'), ''), [u.set('rows', 'NO HOLES')]),
    u.if(u.not(u.eq(u.v('c'), ' ')), [u.setSize(420), u.costumeNumber(u.v('c')), u.gotoXY(-174, -100), u.stamp(), u.setSize(100)]),
    u.set('big', 180), u.setSize(180),
    u.set('text', u.join('ROWS ', u.v('rows'))), u.set('tx', -120), u.set('ty', -78), u.call('stamp text'),
    u.set('big', 130), u.setSize(130),
    // the pattern as bcd.c's table writes it: three hexadecimal digits
    u.set('hex', u.join(u.letterOf(u.add(u.mathop('floor', u.div(u.v('pattern'), 256)), 1), '0123456789ABCDEF'), u.join(u.letterOf(u.add(u.mod(u.mathop('floor', u.div(u.v('pattern'), 16)), 16), 1), '0123456789ABCDEF'), u.letterOf(u.add(u.mod(u.v('pattern'), 16), 1), '0123456789ABCDEF')))),
    u.set('text', u.join('IN THE TABLE: HEX ', u.v('hex'))), u.set('tx', -120), u.set('ty', -112), u.call('stamp text'),
    u.setSize(100),
  ]),
]);
u.script(u.whenFlag(), [u.hide()]);
u.script(u.whenReceive('redraw'), [u.call('draw')]);
u.script(u.whenReceive('punch'), [
  // bcd.c printcard(): upper case, at most 48 columns, a blank for a character with no pattern
  u.clear('cols'), u.set('k', 0), u.set('text', ''),
  u.repeat(u.lengthOf(u.v('line')), [
    u.change('k', 1), u.set('c', u.letterOf(u.v('k'), u.v('line'))),
    u.if(u.lt(u.len('cols'), COLUMNS), [
      u.set('j', u.indexOf('chars', u.v('c'))),
      u.if(u.eq(u.v('c'), ' '), [u.set('j', 1)]),
      u.ifElse(u.gt(u.v('j'), 1), [u.addTo('cols', u.item('holes', u.v('j'))), u.set('text', u.join(u.v('text'), u.item('chars', u.v('j'))))], [u.addTo('cols', 0), u.set('text', u.join(u.v('text'), ' '))]),
    ]),
  ]),
  // keep the upper-case line so the printed characters match the columns
  u.set('line', ''), u.set('k', 0),
  u.repeat(u.lengthOf(u.v('text')), [u.change('k', 1), u.set('c', u.letterOf(u.v('k'), u.v('text'))), u.set('line', u.join(u.v('line'), u.v('c')))]),
  u.call('draw'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const rowDigits = ROW_NAMES.map((r, k) => (k < 2 ? '' : Array.from({ length: COLUMNS }, (_, c) =>
  `<text x="${28 + c * COL_W}" y="${48 + k * ROW_H}" text-anchor="middle" font-family="Sans Serif" font-size="7" fill="#9c8a5e">${r}</text>`).join(''))).join('');
const backdrop = svg(480, 360, `
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#34404f"/><stop offset="1" stop-color="#1f2732"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#bg)"/>
  <path d="M26 12 L468 12 L468 196 L12 196 L12 26 Z" fill="#000" opacity="0.25" transform="translate(3 4)"/>
  <path d="M26 12 L468 12 L468 196 L12 196 L12 26 Z" fill="#f3e2b3" stroke="#c9ad6e" stroke-width="1.5"/>
  <line x1="12" y1="34" x2="468" y2="34" stroke="#d8c38f" stroke-width="1"/>
  <text x="460" y="190" text-anchor="end" font-family="Sans Serif" font-size="6" fill="#a08a58">IBM-STYLE 12-ROW CARD · 48 COLUMNS AS IN bcd.c</text>
  <text x="15" y="${48 + 0 * ROW_H}" font-family="Sans Serif" font-size="6" fill="#9c8a5e">12</text><text x="15" y="${48 + 1 * ROW_H}" font-family="Sans Serif" font-size="6" fill="#9c8a5e">11</text>
  ${rowDigits}
  <rect x="12" y="206" width="456" height="146" rx="10" fill="#18202b" stroke="#3a4a5e" stroke-width="2"/>
  <rect x="24" y="220" width="84" height="120" rx="8" fill="#f3e2b3" stroke="#c9ad6e"/>
  <text x="120" y="338" font-family="Sans Serif" font-size="9" fill="#7f93ad" letter-spacing="1">CLICK A COLUMN OR USE ← → · T TYPES A NEW CARD</text>`);
const glyph = (ch, ink) => svg(10, 12, ch === ' ' ? '' : `<text x="5" y="10" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="10" fill="${ink}">${ch.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')}</text>`);
const hole = svg(7, 10, '<rect x="0.5" y="0.5" width="6" height="9" rx="1" fill="#1a1a1a"/>');
const frame = svg(13, 160, '<rect x="1" y="1" width="11" height="158" rx="3" fill="#ffd166" fill-opacity="0.18" stroke="#e0a100" stroke-width="2"/>');
const { bytes } = await p.write(`${HERE}bcd.sb3`, {
  stage: { builder: s, costumes: [p.costume('card', backdrop, 240, 180)] },
  sprites: [{
    name: 'Puncher', builder: u, visible: false, costumes: [
      ...CHARS.map((c) => p.costume(c === ' ' ? 'space' : c, glyph(c, '#2b2414'), 5, 6)),
      p.costume('hole', hole, 3.5, 5), p.costume('frame', frame, 6.5, 80),
    ],
  }],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (bcd/make-sb3.mjs)',
});
console.log(`bcd.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Puncher ${Object.keys(u.blocks).length}`);
