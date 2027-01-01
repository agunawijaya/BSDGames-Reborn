// Builds pom.sb3: BSD pom(6), "phase of the moon". The phase is the angle D between the Sun and the Moon as seen
// from Earth. Each moves round the sky at a steady rate (two clocks), plus a few corrections because the orbits
// are not circles. potm() is straight out of Duffett-Smith's "Practical Astronomy with Your Calculator".
//
//   node pom/make-sb3.mjs        -> pom/pom.sb3 (+ pom.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const C = { EPSILONg: 279.403303, RHOg: 282.768422, ECCEN: 0.016713, lzero: 318.351648, Pzero: 36.340410, Nzero: 318.510107 };
export const EPOCH_FROM_2000 = 3653; // 1990 Jan 0.0 (= 1989-12-31) is 3653 days before 2000-01-01
const EARTH = { x: -120, y: -20 }, SUN_R = 128, MOON_R = 74;

const p = createProject();
p.globals('days', 'phase', 'today', 'tomorrow', 'D', 'sun', 'moon', 'message', 'date', 'busy', 'text', 'tx', 'ty', 'j',
  'N', 'Msol', 'Ec', 'LambdaSol', 'l', 'Mm', 'Nm', 'Ev', 'Ac', 'A3', 'Mmprime', 'A4', 'lprime', 'V', 'ldprime', 'at',
  'y', 'm', 'd', 'era', 'doe', 'yoe', 'doy', 'mp', 'z', 'answer', 'phase today');
p.broadcasts('show');

// ---- Stage: potm() and the keys -------------------------------------------------------------------------------
const s = p.target();
const adj360 = (name) => s.set(name, s.mod(s.v(name), 360)); // adj360(): keep an angle in 0..360
// My Block "potm": the phase (0 new .. 100 full) for the day "at"; also leaves D, the Sun and the Moon longitudes
s.script(s.define('potm'), [
  s.set('N', s.div(s.mul(360, s.v('at')), 365.242191)), adj360('N'), //                   sec 46 #3
  s.set('Msol', s.sub(s.add(s.v('N'), C.EPSILONg), C.RHOg)), adj360('Msol'), //           sec 46 #4
  s.set('Ec', s.mul(360 / Math.PI * C.ECCEN, s.mathop('sin', s.v('Msol')))), //          sec 46 #5
  s.set('LambdaSol', s.add(s.add(s.v('N'), s.v('Ec')), C.EPSILONg)), adj360('LambdaSol'), // sec 46 #6
  s.set('l', s.add(s.mul(13.1763966, s.v('at')), C.lzero)), adj360('l'), //                sec 65 #4
  s.set('Mm', s.sub(s.sub(s.v('l'), s.mul(0.1114041, s.v('at'))), C.Pzero)), adj360('Mm'), // sec 65 #5
  s.set('Nm', s.sub(C.Nzero, s.mul(0.0529539, s.v('at')))), adj360('Nm'), //               sec 65 #6
  s.set('Ev', s.mul(1.2739, s.mathop('sin', s.sub(s.mul(2, s.sub(s.v('l'), s.v('LambdaSol'))), s.v('Mm'))))), // #7
  s.set('Ac', s.mul(0.1858, s.mathop('sin', s.v('Msol')))), //                             sec 65 #8
  s.set('A3', s.mul(0.37, s.mathop('sin', s.v('Msol')))),
  s.set('Mmprime', s.sub(s.sub(s.add(s.v('Mm'), s.v('Ev')), s.v('Ac')), s.v('A3'))), //    sec 65 #9
  s.set('Ec', s.mul(6.2886, s.mathop('sin', s.v('Mmprime')))), //                          sec 65 #10
  s.set('A4', s.mul(0.214, s.mathop('sin', s.mul(2, s.v('Mmprime'))))), //                  sec 65 #11
  s.set('lprime', s.add(s.sub(s.add(s.add(s.v('l'), s.v('Ev')), s.v('Ec')), s.v('Ac')), s.v('A4'))), // #12
  s.set('V', s.mul(0.6583, s.mathop('sin', s.mul(2, s.sub(s.v('lprime'), s.v('LambdaSol')))))), // #13
  s.set('ldprime', s.add(s.v('lprime'), s.v('V'))), //                                     sec 65 #14
  s.set('D', s.sub(s.v('ldprime'), s.v('LambdaSol'))), //                                   sec 67 #2
  s.set('phase', s.mul(50, s.sub(1, s.mathop('cos', s.v('D'))))), //                        sec 67 #3
]);
// My Block "date of days": turn the day count back into year-month-day (Hinnant's civil_from_days)
s.script(s.define('date of days'), [
  s.set('z', s.add(s.mathop('floor', s.sub(s.v('days'), EPOCH_FROM_2000)), 730425)), // days since 0000-03-01
  s.set('era', s.mathop('floor', s.div(s.v('z'), 146097))), s.set('doe', s.sub(s.v('z'), s.mul(s.v('era'), 146097))),
  s.set('yoe', s.mathop('floor', s.div(s.sub(s.sub(s.add(s.v('doe'), s.mathop('floor', s.div(s.v('doe'), 36524))), s.mathop('floor', s.div(s.v('doe'), 1460))), s.mathop('floor', s.div(s.v('doe'), 146096))), 365))),
  s.set('y', s.add(s.v('yoe'), s.mul(s.v('era'), 400))),
  s.set('doy', s.sub(s.v('doe'), s.sub(s.add(s.mul(365, s.v('yoe')), s.mathop('floor', s.div(s.v('yoe'), 4))), s.mathop('floor', s.div(s.v('yoe'), 100))))),
  s.set('mp', s.mathop('floor', s.div(s.add(s.mul(5, s.v('doy')), 2), 153))),
  s.set('d', s.add(s.sub(s.v('doy'), s.mathop('floor', s.div(s.add(s.mul(153, s.v('mp')), 2), 5))), 1)),
  s.ifElse(s.lt(s.v('mp'), 10), [s.set('m', s.add(s.v('mp'), 3))], [s.set('m', s.sub(s.v('mp'), 9))]),
  s.if(s.lt(s.v('m'), 3), [s.change('y', 1)]),
  s.set('date', s.join(s.join(s.v('y'), '-'), s.join(s.join(s.mathop('floor', s.div(s.v('m'), 10)), s.mod(s.v('m'), 10)), s.join('-', s.join(s.mathop('floor', s.div(s.v('d'), 10)), s.mod(s.v('d'), 10)))))),
]);
// My Block "days of date": year-month-day (in y, m, d) to pom's day count, midnight (Hinnant's days_from_civil)
s.script(s.define('days of date'), [
  s.if(s.lt(s.v('m'), 3), [s.change('y', -1)]),
  s.set('era', s.mathop('floor', s.div(s.v('y'), 400))), s.set('yoe', s.sub(s.v('y'), s.mul(s.v('era'), 400))),
  s.ifElse(s.gt(s.v('m'), 2), [s.set('mp', s.sub(s.v('m'), 3))], [s.set('mp', s.add(s.v('m'), 9))]),
  s.set('doy', s.sub(s.add(s.mathop('floor', s.div(s.add(s.mul(153, s.v('mp')), 2), 5)), s.v('d')), 1)),
  s.set('doe', s.add(s.sub(s.add(s.mul(s.v('yoe'), 365), s.mathop('floor', s.div(s.v('yoe'), 4))), s.mathop('floor', s.div(s.v('yoe'), 100))), s.v('doy'))),
  s.set('days', s.add(s.sub(s.add(s.mul(s.v('era'), 146097), s.v('doe')), 730425), EPOCH_FROM_2000)),
]);
// pom's main(): today = potm(days) + .5, then the words
const describe = [
  s.set('at', s.v('days')), s.call('potm'), s.set('phase today', s.v('phase')), s.set('today', s.add(s.v('phase'), 0.5)),
  s.set('sun', s.v('LambdaSol')), s.set('moon', s.mod(s.v('ldprime'), 360)), s.set('at', s.add(s.v('days'), 1)),
  s.ifElse(s.eq(s.mathop('floor', s.v('today')), 100), [s.set('message', 'Full')], [
    s.ifElse(s.eq(s.mathop('floor', s.v('today')), 0), [s.set('message', 'New')], [
      s.call('potm'), s.set('tomorrow', s.v('phase')), // potm(days + 1); potm also moved LambdaSol, so sun/moon were saved first
      s.ifElse(s.eq(s.mathop('floor', s.v('today')), 50), [
        s.ifElse(s.gt(s.v('tomorrow'), s.v('today')), [s.set('message', 'at the First Quarter')], [s.set('message', 'at the Last Quarter')]),
      ], [
        s.change('today', -0.5),
        s.ifElse(s.gt(s.v('tomorrow'), s.v('today')), [s.set('message', 'Waxing')], [s.set('message', 'Waning')]),
        s.if(s.gt(s.v('today'), 50), [s.set('message', s.join(s.v('message'), s.join(' Gibbous (', s.join(s.round(s.v('today')), '% of Full)'))))]),
        s.if(s.lt(s.v('today'), 50), [s.set('message', s.join(s.v('message'), s.join(' Crescent (', s.join(s.round(s.v('today')), '% of Full)'))))]),
      ]),
    ]),
  ]),
  // the angle for the picture, from today's Sun and Moon (the potm for tomorrow changed D)
  s.set('D', s.mod(s.sub(s.v('moon'), s.v('sun')), 360)),
  s.call('date of days'), s.broadcastWait('show'),
];
s.script(s.define('describe', false), describe);
s.script(s.whenFlag(), [s.set('busy', 1), s.set('days', s.add(s.mathop('floor', s.block('sensing_dayssince2000')), EPOCH_FROM_2000)), s.call('describe', false), s.set('busy', 0)]);
for (const [key, step] of [['right arrow', 1], ['left arrow', -1], ['up arrow', 7], ['down arrow', -7]]) {
  s.script(s.whenKey(key), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.change('days', step), s.call('describe', false), s.set('busy', 0)])]);
}
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.set('days', s.add(s.mathop('floor', s.block('sensing_dayssince2000')), EPOCH_FROM_2000)), s.call('describe', false), s.set('busy', 0)])]);
s.script(s.whenKey('t'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.ask('A date as YYYY-MM-DD'), s.set('answer', s.answer()),
    s.if(s.eq(s.lengthOf(s.v('answer')), 10), [
      s.set('y', s.join(s.join(s.letterOf(1, s.v('answer')), s.letterOf(2, s.v('answer'))), s.join(s.letterOf(3, s.v('answer')), s.letterOf(4, s.v('answer'))))),
      s.set('m', s.join(s.letterOf(6, s.v('answer')), s.letterOf(7, s.v('answer')))),
      s.set('d', s.join(s.letterOf(9, s.v('answer')), s.letterOf(10, s.v('answer')))),
      s.set('y', s.add(s.v('y'), 0)), s.set('m', s.add(s.v('m'), 0)), s.set('d', s.add(s.v('d'), 0)),
      s.if(s.and(s.and(s.gt(s.v('m'), 0), s.lt(s.v('m'), 13)), s.and(s.gt(s.v('d'), 0), s.lt(s.v('d'), 32))), [s.call('days of date'), s.call('describe', false)]),
    ]),
    s.set('busy', 0),
  ]),
]);

// ---- Sky: the top-down picture and the words ---------------------------------------------------------------------
const k = p.target();
k.script(k.define('stamp text'), [
  k.set('j', 0),
  k.repeat(k.lengthOf(k.v('text')), [
    k.change('j', 1),
    k.if(k.not(k.eq(k.letterOf(k.v('j'), k.v('text')), ' ')), [k.costumeNumber(k.join('g', k.letterOf(k.v('j'), k.v('text')))), k.gotoXY(k.v('tx'), k.v('ty')), k.stamp()]),
    k.change('tx', k.mul(8, k.div(k.block('looks_size'), 100))),
  ]),
]);
k.script(k.whenFlag(), [k.hide()]);
k.script(k.whenReceive('show'), [k.call('draw')]);
// a My Block run without screen refresh: the whole picture appears at once
k.script(k.define('draw'), [
  k.clearPen(), k.setSize(100),
  // rays from Earth to the Sun and to the Moon, with the angle D between them
  k.penSize(2), k.penColor('#ffd166'), k.penUp(), k.gotoXY(EARTH.x, EARTH.y), k.penDown(),
  k.gotoXY(k.add(EARTH.x, k.mul(SUN_R - 18, k.mathop('cos', k.v('sun')))), k.add(EARTH.y, k.mul(SUN_R - 18, k.mathop('sin', k.v('sun'))))), k.penUp(),
  k.penColor('#c9d6ea'), k.gotoXY(EARTH.x, EARTH.y), k.penDown(),
  k.gotoXY(k.add(EARTH.x, k.mul(MOON_R - 10, k.mathop('cos', k.v('moon')))), k.add(EARTH.y, k.mul(MOON_R - 10, k.mathop('sin', k.v('moon'))))), k.penUp(),
  k.penColor('#ff8fa3'), k.penSize(3), k.set('j', 0),
  k.gotoXY(k.add(EARTH.x, k.mul(30, k.mathop('cos', k.v('sun')))), k.add(EARTH.y, k.mul(30, k.mathop('sin', k.v('sun'))))), k.penDown(),
  k.repeat(36, [k.change('j', 1), k.gotoXY(k.add(EARTH.x, k.mul(30, k.mathop('cos', k.add(k.v('sun'), k.mul(k.v('D'), k.div(k.v('j'), 36)))))), k.add(EARTH.y, k.mul(30, k.mathop('sin', k.add(k.v('sun'), k.mul(k.v('D'), k.div(k.v('j'), 36)))))))]),
  k.penUp(),
  k.costume('sun'), k.gotoXY(k.add(EARTH.x, k.mul(SUN_R, k.mathop('cos', k.v('sun')))), k.add(EARTH.y, k.mul(SUN_R, k.mathop('sin', k.v('sun'))))), k.stamp(),
  k.costume('earth'), k.gotoXY(EARTH.x, EARTH.y), k.stamp(),
  k.costume('small moon'), k.gotoXY(k.add(EARTH.x, k.mul(MOON_R, k.mathop('cos', k.v('moon')))), k.add(EARTH.y, k.mul(MOON_R, k.mathop('sin', k.v('moon'))))), k.stamp(),
  // the Moon as we see it: costume by the angle D, in steps of 10 degrees
  k.costumeNumber(k.join('phase ', k.mod(k.round(k.div(k.v('D'), 10)), 36))), k.gotoXY(140, 46), k.stamp(),
  // the words
  k.setSize(110), k.set('text', k.v('date')), k.set('tx', 86), k.set('ty', -70), k.call('stamp text'),
  k.setSize(90), k.set('text', k.join('D = ', k.join(k.round(k.v('D')), ' deg'))), k.set('tx', 86), k.set('ty', -92), k.call('stamp text'),
  k.setSize(100), k.set('text', k.join('The Moon is ', k.v('message'))), k.set('tx', -222), k.set('ty', -150), k.call('stamp text'),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const R = 62;
function phaseSvg(E) { // the lit part for elongation E (0 = new, 180 = full), waxing lit on the right
  const waxing = E <= 180, e = waxing ? E : 360 - E, rx = Math.abs(Math.cos((e * Math.PI) / 180)) * R;
  const lit = e === 0 ? '' : e === 180 ? `<circle cx="0" cy="0" r="${R}" fill="url(#lit)"/>`
    : `<path d="M0 ${-R} A${R} ${R} 0 0 1 0 ${R} A${rx.toFixed(2)} ${R} 0 0 ${e > 90 ? 1 : 0} 0 ${-R} Z" fill="url(#lit)"/>`;
  const craters = [[-18, -22, 9], [20, 14, 12], [-26, 20, 7], [8, -34, 6], [30, -12, 5], [-6, 36, 8], [-38, -4, 6]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#000" opacity="0.13"/>`).join('');
  return svg(2 * R + 40, 2 * R + 40, `<defs><radialGradient id="lit" cx="45%" cy="40%" r="70%"><stop offset="0" stop-color="#fffbe9"/><stop offset="1" stop-color="#d9d2b8"/></radialGradient></defs>
    <g transform="translate(${R + 20} ${R + 20})">
      <circle r="${R + 14}" fill="#c9d6ea" opacity="0.08"/>
      <circle r="${R}" fill="#2c3140"/>
      <g transform="scale(${waxing ? 1 : -1} 1)">${lit}</g>
      ${craters}
      <circle r="${R}" fill="none" stroke="#000" stroke-opacity="0.25"/>
    </g>`);
}
const CH = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-()%=.'];
const glyph = (ch) => svg(9, 15, `<text x="4.5" y="11" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#e8eef8">${ch}</text>`);
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); // scattered, not in rows
const stars = Array.from({ length: 70 }, (_, n) => { const x = rnd() * 480, y = rnd() * 300; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${n % 7 === 0 ? 1.3 : 0.7}" fill="#fff" opacity="${0.3 + (n % 5) / 10}"/>`; }).join('');
const backdrop = svg(480, 360, `
  <defs><radialGradient id="sky" cx="30%" cy="40%" r="90%"><stop offset="0" stop-color="#1a2440"/><stop offset="1" stop-color="#070a14"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#sky)"/>${stars}
  <circle cx="${240 + EARTH.x}" cy="${180 - EARTH.y}" r="${MOON_R}" fill="none" stroke="#8ea3c7" stroke-opacity="0.35" stroke-dasharray="3 4"/>
  <circle cx="${240 + EARTH.x}" cy="${180 - EARTH.y}" r="${SUN_R}" fill="none" stroke="#ffd166" stroke-opacity="0.18" stroke-dasharray="2 6"/>
  <text x="14" y="24" font-family="Sans Serif" font-size="9" fill="#8ea3c7" letter-spacing="1.5">SEEN FROM ABOVE (NOT TO SCALE)</text>
  <text x="300" y="24" font-family="Sans Serif" font-size="9" fill="#8ea3c7" letter-spacing="1.5">SEEN FROM EARTH</text>
  <rect x="6" y="316" width="468" height="38" rx="6" fill="#0b1020" stroke="#2a3654"/>
  <text x="470" y="306" text-anchor="end" font-family="Sans Serif" font-size="9" fill="#6b7d99">← → day · ↑ ↓ week · t date · n now</text>`);
const sun = svg(44, 44, `<circle cx="22" cy="22" r="20" fill="#ffd166" opacity="0.25"/><circle cx="22" cy="22" r="12" fill="#ffd166"/><circle cx="19" cy="19" r="5" fill="#fff3c4" opacity="0.8"/>`);
const earth = svg(30, 30, `<circle cx="15" cy="15" r="12" fill="#2f6fb3"/><path d="M8 10 q 5 -4 9 0 q 3 4 -2 6 q -6 2 -7 -6 Z M17 18 q 4 -1 5 3 q -3 3 -6 1 Z" fill="#5aa469"/><circle cx="15" cy="15" r="12" fill="none" stroke="#9cc3ea" stroke-width="1"/>`);
const smallMoon = svg(14, 14, `<circle cx="7" cy="7" r="5.5" fill="#e6e0c8" stroke="#8d8875" stroke-width="0.8"/>`);
const { bytes } = await p.write(`${HERE}pom.sb3`, {
  stage: { builder: s, costumes: [p.costume('night sky', backdrop, 240, 180)] },
  sprites: [{
    name: 'Sky', builder: k, visible: false, costumes: [
      p.costume('sun', sun, 22, 22), p.costume('earth', earth, 15, 15), p.costume('small moon', smallMoon, 7, 7),
      ...Array.from({ length: 36 }, (_, n) => p.costume('phase ' + n, phaseSvg(n * 10), R + 20, R + 20)),
      ...CH.map((c) => p.costume('g' + c, glyph(c), 4.5, 7.5)),
    ],
  }],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (pom/make-sb3.mjs)',
});
console.log(`pom.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Sky ${Object.keys(k.blocks).length}`);
