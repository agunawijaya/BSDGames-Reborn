// Builds sail.sb3: BSD sail(6)'s maxmove(). How far a square-rigged ship can move in one turn depends on its
// heading compared with the wind: best with the wind on the quarter, slower with it dead astern or on the beam,
// crawling close-hauled, and nothing at all straight into it. The numbers come from the table WET[wind][class].
//
//   node sail/make-sb3.mjs        -> sail/sail.sb3 (+ sail.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
// sail/globals.c: WET[windspeed][class - 1] = { A, B, C, D }
export const WET = [
  [[9, 9, 9, 9], [9, 9, 9, 9], [9, 9, 9, 9], [9, 9, 9, 9], [9, 9, 9, 9], [9, 9, 9, 9]],
  [[3, 2, 2, 0], [3, 2, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0], [2, 1, 0, 0], [2, 1, 0, 0]],
  [[1, 1, 1, 0], [1, 1, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0], [1, 0, 0, 0]],
  [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]],
  [[0, 0, 0, 0], [1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 0, 0], [2, 2, 1, 0], [2, 2, 1, 0]],
  [[1, 0, 0, 0], [1, 1, 0, 0], [1, 1, 1, 0], [1, 1, 1, 0], [3, 2, 2, 0], [3, 2, 2, 0]],
  [[2, 1, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0], [3, 2, 1, 0], [3, 3, 2, 0], [3, 3, 2, 0]],
];
// three ships from sail/globals.c specs[]: battle sail speed bs, full sail speed fs, class
export const SHIPS = [
  { name: 'sloop, 19 guns', bs: 4, fs: 7, cls: 5 },
  { name: 'frigate, 44 guns', bs: 4, fs: 6, cls: 3 },
  { name: 'first-rate, 98 guns', bs: 3, fs: 5, cls: 1 },
];
const WINDS = ['calm', 'light airs', 'light breeze', 'moderate breeze', 'fresh breeze', 'strong breeze', 'gale'];
const POINTS = ['running', 'broad reach', 'beam reach', 'close-hauled', 'in irons', 'close-hauled', 'beam reach', 'broad reach'];
const DIRS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const C = { x: -58, y: -14 };

const p = createProject();
p.globals('ship', 'dir', 'winddir', 'windspeed', 'full', 'bs', 'fs', 'class', 'move', 'rel', 'k', 'busy', 'text', 'tx', 'ty', 'j', 'len', 'angle');
p.lists('speeds', 'wet A', 'wet B', 'wet C', 'wet D', 'ship names', 'ship bs', 'ship fs', 'ship class', 'wind names', 'points', 'dir names');
// WET flattened: item (windspeed x 6 + class) of "wet A" is WET[windspeed][class - 1].A
p.listValues('wet A', WET.flat().map((e) => e[0])); p.listValues('wet B', WET.flat().map((e) => e[1]));
p.listValues('wet C', WET.flat().map((e) => e[2])); p.listValues('wet D', WET.flat().map((e) => e[3]));
p.listValues('ship names', SHIPS.map((s) => s.name)); p.listValues('ship bs', SHIPS.map((s) => s.bs));
p.listValues('ship fs', SHIPS.map((s) => s.fs)); p.listValues('ship class', SHIPS.map((s) => s.cls));
p.listValues('wind names', WINDS); p.listValues('points', POINTS); p.listValues('dir names', DIRS);
p.broadcasts('redraw');

// ---- Stage: maxmove() and the keys -----------------------------------------------------------------------------
const s = p.target();
const wet = (field) => s.item(`wet ${field}`, s.add(s.mul(s.v('windspeed'), 6), s.v('class')));
// My Block "maxmove": how far the ship can go heading "k" (1 = N, 2 = NE ... 8 = NW), rigging intact
s.script(s.define('maxmove'), [
  s.ifElse(s.eq(s.v('full'), 1), [s.set('move', s.v('fs'))], [s.set('move', s.v('bs'))]),
  s.set('rel', s.mod(s.sub(s.v('k'), s.v('winddir')), 8)), // 0 = going where the wind goes
  s.ifElse(s.eq(s.v('rel'), 0), [s.change('move', s.sub(0, s.add(1, wet('B'))))], [
    s.ifElse(s.or(s.eq(s.v('rel'), 2), s.eq(s.v('rel'), 6)), [s.change('move', s.sub(0, s.add(1, wet('C'))))], [
      s.ifElse(s.or(s.eq(s.v('rel'), 3), s.eq(s.v('rel'), 5)), [s.set('move', s.sub(s.add(1, s.v('full')), wet('D')))], [
        s.ifElse(s.eq(s.v('rel'), 4), [s.set('move', 0)], [s.change('move', s.sub(0, wet('A')))]),
      ]),
    ]),
  ]),
  s.if(s.lt(s.v('move'), 0), [s.set('move', 0)]),
]);
const refresh = [
  s.set('bs', s.item('ship bs', s.v('ship'))), s.set('fs', s.item('ship fs', s.v('ship'))), s.set('class', s.item('ship class', s.v('ship'))),
  s.clear('speeds'), s.set('k', 0), s.repeat(8, [s.change('k', 1), s.call('maxmove'), s.addTo('speeds', s.v('move'))]),
  s.broadcastWait('redraw'),
];
s.script(s.define('refresh', false), refresh);
s.script(s.whenFlag(), [s.set('busy', 1), s.set('ship', 2), s.set('dir', 2), s.set('winddir', 5), s.set('windspeed', 3), s.set('full', 0), s.call('refresh', false), s.set('busy', 0)]);
const onKey = (key, change) => s.script(s.whenKey(key), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), ...change, s.call('refresh', false), s.set('busy', 0)])]);
onKey('right arrow', [s.set('dir', s.add(s.mod(s.v('dir'), 8), 1))]);
onKey('left arrow', [s.set('dir', s.add(s.mod(s.add(s.v('dir'), 6), 8), 1))]);
onKey('up arrow', [s.if(s.lt(s.v('windspeed'), 6), [s.change('windspeed', 1)])]);
onKey('down arrow', [s.if(s.gt(s.v('windspeed'), 0), [s.change('windspeed', -1)])]);
onKey('w', [s.set('winddir', s.add(s.mod(s.v('winddir'), 8), 1))]);
onKey('f', [s.set('full', s.sub(1, s.v('full')))]);
onKey('s', [s.set('ship', s.add(s.mod(s.v('ship'), 3), 1))]);

// ---- Rose: the eight petals, the ship and the words -------------------------------------------------------------
const r = p.target();
r.script(r.define('stamp text'), [
  r.set('j', 0),
  r.repeat(r.lengthOf(r.v('text')), [
    r.change('j', 1),
    r.if(r.not(r.eq(r.letterOf(r.v('j'), r.v('text')), ' ')), [r.costumeNumber(r.join('g', r.letterOf(r.v('j'), r.v('text')))), r.gotoXY(r.v('tx'), r.v('ty')), r.stamp()]),
    r.change('tx', 7),
  ]),
]);
r.script(r.whenFlag(), [r.hide()]);
r.script(r.whenReceive('redraw'), [r.call('draw')]);
// a My Block run without screen refresh: the whole rose appears at once
r.script(r.define('draw'), [
  r.clearPen(), r.set('k', 0),
  r.repeat(8, [
    r.change('k', 1), r.set('angle', r.mul(r.sub(r.v('k'), 1), 45)), r.set('len', r.add(34, r.mul(r.item('speeds', r.v('k')), 16))),
    r.penSize(16), r.ifElse(r.eq(r.v('k'), r.v('dir')), [r.penColor('#ffd166')], [r.ifElse(r.eq(r.item('speeds', r.v('k')), 0), [r.penColor('#d1495b')], [r.penColor('#6fb3c9')])]),
    r.penUp(), r.gotoXY(r.add(C.x, r.mul(20, r.mathop('sin', r.v('angle')))), r.add(C.y, r.mul(20, r.mathop('cos', r.v('angle'))))), r.penDown(),
    r.gotoXY(r.add(C.x, r.mul(r.v('len'), r.mathop('sin', r.v('angle')))), r.add(C.y, r.mul(r.v('len'), r.mathop('cos', r.v('angle'))))), r.penUp(),
    r.set('text', r.item('speeds', r.v('k'))), r.set('tx', r.add(C.x, r.mul(r.add(r.v('len'), 14), r.mathop('sin', r.v('angle'))))), r.set('ty', r.add(C.y, r.mul(r.add(r.v('len'), 14), r.mathop('cos', r.v('angle'))))), r.call('stamp text'),
  ]),
  // the right-hand panel
  r.set('tx', 96), r.set('ty', 132), r.set('text', r.item('ship names', r.v('ship'))), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', 112), r.ifElse(r.eq(r.v('full'), 1), [r.set('text', 'full sails')], [r.set('text', 'battle sails')]), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', 80), r.set('text', r.item('wind names', r.add(r.v('windspeed'), 1))), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', 60), r.set('text', r.join('wind to ', r.item('dir names', r.v('winddir')))), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', 28), r.set('text', r.join('heading ', r.item('dir names', r.v('dir')))), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', 8), r.set('text', r.item('points', r.add(r.mod(r.sub(r.v('dir'), r.v('winddir')), 8), 1))), r.call('stamp text'),
  r.set('tx', 96), r.set('ty', -12), r.set('text', r.join(r.item('speeds', r.v('dir')), ' moves a turn')), r.call('stamp text'),
]);
const ship = p.target();
ship.script(ship.whenFlag(), [ship.show(), ship.setSize(135), ship.gotoXY(C.x, C.y)]);
ship.script(ship.whenReceive('redraw'), [
  ship.costumeNumber(ship.v('ship')), ship.front(),
  ship.block('motion_pointindirection', { inputs: { DIRECTION: ship.num(ship.add(90, ship.mul(ship.sub(ship.v('dir'), 1), 45))) } }),
]);
const wind = p.target();
wind.script(wind.whenFlag(), [wind.show(), wind.gotoXY(160, -100)]);
wind.script(wind.whenReceive('redraw'), [
  wind.block('motion_pointindirection', { inputs: { DIRECTION: wind.num(wind.add(90, wind.mul(wind.sub(wind.v('winddir'), 1), 45))) } }),
  wind.block('looks_seteffectto', { inputs: { VALUE: wind.num(wind.sub(100, wind.mul(wind.v('windspeed'), 16))) }, fields: { EFFECT: ['GHOST', null] } }),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const CH = [...'abcdefghijklmnopqrstuvwxyzNESW0123456789,-'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f4f8fc">${ch}</text>`);
// a square rigger seen from above, bow pointing up: a costume drawn this way points up at direction 90, so
// heading k (1 = N) is direction 90 + (k - 1) x 45
const shipArt = (masts, len, beam) => svg(beam + 40, len + 24, `
  <g transform="translate(${(beam + 40) / 2} ${(len + 24) / 2})">
    <path d="M0 ${-len / 2} C ${beam / 2} ${-len / 4} ${beam / 2} ${len / 3} ${beam / 3} ${len / 2} L ${-beam / 3} ${len / 2} C ${-beam / 2} ${len / 3} ${-beam / 2} ${-len / 4} 0 ${-len / 2} Z" fill="#6b4226" stroke="#3b2413" stroke-width="1.5"/>
    <path d="M0 ${-len / 2 + 5} C ${beam / 2 - 4} ${-len / 4} ${beam / 2 - 4} ${len / 3 - 2} ${beam / 3 - 3} ${len / 2 - 4} L ${-beam / 3 + 3} ${len / 2 - 4} C ${-beam / 2 + 4} ${len / 3 - 2} ${-beam / 2 + 4} ${-len / 4} 0 ${-len / 2 + 5} Z" fill="#b98a55"/>
    ${Array.from({ length: 5 }, (_, k) => `<line x1="${-beam / 2 + 5}" y1="${-len / 4 + k * (len / 7)}" x2="${beam / 2 - 5}" y2="${-len / 4 + k * (len / 7)}" stroke="#9c6f3f" stroke-width="0.6"/>`).join('')}
    <line x1="0" y1="${-len / 2}" x2="0" y2="${-len / 2 - 9}" stroke="#3b2413" stroke-width="2.2" stroke-linecap="round"/><path d="M0 ${-len / 2 - 8} L5 ${-len / 2 - 2} L-5 ${-len / 2 - 2} Z" fill="#f7f3e8" stroke="#b8b09a" stroke-width="0.6"/><rect x="-3" y="${len / 2 - 6}" width="6" height="4" fill="#c0392b"/>
    ${Array.from({ length: masts }, (_, k) => { const y = -len / 3 + k * (len / (masts + 0.6)); return `<path d="M${-beam / 2 - 14} ${y + 3} Q 0 ${y - 7} ${beam / 2 + 14} ${y + 3} L ${beam / 2 + 12} ${y + 7} Q 0 ${y - 2} ${-beam / 2 - 12} ${y + 7} Z" fill="#f7f3e8" stroke="#b8b09a" stroke-width="0.8"/><circle cx="0" cy="${y + 4}" r="2.2" fill="#3b2413"/>`; }).join('')}
  </g>`);
const windArt = svg(70, 70, `
  <circle cx="35" cy="35" r="33" fill="#0f2a3d" stroke="#6fb3c9" stroke-width="1.5"/>
  <path d="M35 8 L46 30 L38 28 L38 60 L32 60 L32 28 L24 30 Z" fill="#e8f4fb"/>
  <text x="35" y="67" text-anchor="middle" font-family="Sans Serif" font-size="7" fill="#9cc7da">WIND</text>`);
const backdrop = svg(480, 360, `
  <defs><radialGradient id="sea" cx="35%" cy="55%" r="80%"><stop offset="0" stop-color="#1f6f8b"/><stop offset="1" stop-color="#0c3347"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#sea)"/>
  ${Array.from({ length: 40 }, (_, k) => { const x = (k * 97) % 470, y = (k * 53) % 350; return `<path d="M${x} ${y} q 6 -4 12 0 q 6 4 12 0" stroke="#ffffff" stroke-opacity="0.12" fill="none"/>`; }).join('')}
  <circle cx="${240 + C.x}" cy="${180 - C.y}" r="150" fill="none" stroke="#a9d4e4" stroke-opacity="0.35" stroke-width="1.5"/>
  <circle cx="${240 + C.x}" cy="${180 - C.y}" r="26" fill="#0c3347" stroke="#a9d4e4" stroke-opacity="0.5"/>
  ${DIRS.map((d, k) => { const a = (k * 45 * Math.PI) / 180; return `<text x="${(240 + C.x + Math.sin(a) * 162).toFixed(1)}" y="${(180 - C.y - Math.cos(a) * 162 + 4).toFixed(1)}" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="${d.length === 1 ? 13 : 9}" fill="#e0f0f7">${d}</text>`; }).join('')}
  <rect x="330" y="30" width="144" height="190" rx="8" fill="#0a2230" fill-opacity="0.75" stroke="#6fb3c9" stroke-opacity="0.5"/>
  <text x="466" y="348" text-anchor="end" font-family="Sans Serif" font-size="9" fill="#a9d4e4">← → turn · ↑ ↓ wind · w wind turns · f sails · s ship</text>`);
const { bytes } = await p.write(`${HERE}sail.sb3`, {
  stage: { builder: s, costumes: [p.costume('open sea', backdrop, 240, 180)] },
  sprites: [
    { name: 'Rose', builder: r, visible: false, costumes: CH.map((c) => p.costume('g' + c, glyph(c), 4, 7)) },
    { name: 'Ship', builder: ship, rotationStyle: 'all around', costumes: [p.costume('sloop', shipArt(1, 46, 16), 28, 35), p.costume('frigate', shipArt(3, 66, 20), 30, 45), p.costume('first-rate', shipArt(3, 80, 26), 33, 52)] },
    { name: 'Wind', builder: wind, rotationStyle: 'all around', costumes: [p.costume('wind', windArt, 35, 35)] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (sail/make-sb3.mjs)',
});
console.log(`sail.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Rose ${Object.keys(r.blocks).length}`);
