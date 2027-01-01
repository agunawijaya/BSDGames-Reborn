// Builds banner.sb3: BSD banner(6) prints huge letters down a line-printer page. Its whole font is a table of
// small numbers, run-length encoded: "put y #'s at column x", "print this line n times", "that was the last
// line of this letter". The Scratch project runs the very same bytes, taken out of banner.c at build time.
//
//   node banner/make-sb3.mjs        -> banner/banner.sb3 (+ banner.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';
import { CHARS, glyphBytes } from './font.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const MAX_CHARS = 12, LEFT = -222, WIDTH = 444, BOTTOM = -128, ROW_H = 2.05, MAX_SCALE = 4;

// the font for the characters Scratch can tell apart (it does not see upper and lower case as different)
const data = [], starts = [];
for (const ch of CHARS) { starts.push(data.length + 1); data.push(...glyphBytes(ch)); }

const p = createProject();
p.globals('message', 'bytes read', 'hashes printed', 'lines', 'scale', 'mode', 'slow', 'busy', 'k', 'c', 'pc', 'x', 'y',
  'n', 'term', 'r', 'col', 'shown');
p.lists('chars', 'starts', 'data', 'run x', 'run y');
p.broadcasts('print', 'head');
// the font is saved inside the project as two filled lists ({data.length} numbers would be far too many blocks)
p.listValues('starts', starts);
p.listValues('data', data);

// ---- Stage: the font and the keys -----------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [
  s.set('busy', 1), s.set('slow', 1),
  s.clear('chars'), ...CHARS.map((c) => s.addTo('chars', c)),
  s.set('message', 'BSD 1980'), s.broadcastWait('print'), s.set('busy', 0),
]);
s.script(s.whenKey('space'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('print'), s.set('busy', 0)])]);
s.script(s.whenKey('t'), [
  s.if(s.eq(s.v('busy'), 0), [
    s.set('busy', 1), s.ask(`What should the banner say? (up to ${MAX_CHARS} characters)`), s.set('message', s.answer()),
    s.broadcastWait('print'), s.set('busy', 0),
  ]),
]);
s.script(s.whenKey('f'), [s.set('slow', s.sub(1, s.v('slow')))]);

// ---- Printer: banner.c's main loop ----------------------------------------------------------------------------
const pr = p.target();
// My Block "print one line": the # runs of the current line become one column of the banner
pr.script(pr.define('print one line'), [
  pr.set('r', 0),
  pr.repeat(pr.len('run x'), [
    pr.change('r', 1),
    pr.change('hashes printed', pr.item('run y', pr.v('r'))),
    pr.penUp(), pr.gotoXY(pr.v('col'), pr.add(BOTTOM, pr.mul(pr.item('run x', pr.v('r')), ROW_H))), pr.penDown(),
    pr.gotoXY(pr.v('col'), pr.add(BOTTOM, pr.mul(pr.sub(pr.add(pr.item('run x', pr.v('r')), pr.item('run y', pr.v('r'))), 1), ROW_H))),
    pr.penUp(),
  ]),
]);
// My Block "run letter": walk one letter's bytes. mode 0 only counts the lines, mode 1 prints them
pr.script(pr.define('run letter', false), [
  pr.set('pc', pr.item('starts', pr.v('k'))), pr.set('term', 0), pr.clear('run x'), pr.clear('run y'),
  pr.repeatUntil(pr.eq(pr.v('term'), 1), [
    pr.set('x', pr.item('data', pr.v('pc'))),
    pr.ifElse(pr.gt(pr.v('x'), 127), [
      // 128 + n: print the current line n times (above 192: and that was the letter's last byte)
      pr.if(pr.gt(pr.v('x'), 192), [pr.set('term', 1)]),
      pr.set('n', pr.mod(pr.v('x'), 64)),
      pr.repeat(pr.v('n'), [
        pr.change('lines', 1),
        pr.if(pr.eq(pr.v('mode'), 1), [
          pr.call('print one line'),
          pr.set('col', pr.add(LEFT, pr.mul(pr.v('lines'), pr.v('scale')))),
          pr.if(pr.eq(pr.v('slow'), 1), [pr.broadcast('head'), pr.wait(0)]),
        ]),
      ]),
      pr.clear('run x'), pr.clear('run y'),
      pr.change('pc', 1), pr.if(pr.eq(pr.v('mode'), 1), [pr.change('bytes read', 1)]),
    ], [
      // otherwise: put (next byte) #'s starting at column x
      pr.addTo('run x', pr.v('x')), pr.addTo('run y', pr.item('data', pr.add(pr.v('pc'), 1))),
      pr.change('pc', 2), pr.if(pr.eq(pr.v('mode'), 1), [pr.change('bytes read', 2)]),
    ]),
  ]),
]);
const eachLetter = (body) => [
  pr.set('c', 0),
  pr.repeat(pr.lengthOf(pr.v('shown')), [
    pr.change('c', 1), pr.set('k', pr.indexOf('chars', pr.letterOf(pr.v('c'), pr.v('shown')))),
    pr.if(pr.gt(pr.v('k'), 0), body),
  ]),
];
pr.script(pr.whenFlag(), [pr.hide()]);
pr.script(pr.whenReceive('print'), [
  pr.clearPen(), pr.set('bytes read', 0), pr.set('hashes printed', 0),
  // keep the first 12 characters the font has ("banner.c: not in the character set" for the others)
  pr.set('shown', ''), pr.set('c', 0),
  pr.repeat(pr.lengthOf(pr.v('message')), [
    pr.change('c', 1),
    pr.if(pr.and(pr.gt(pr.indexOf('chars', pr.letterOf(pr.v('c'), pr.v('message'))), 0), pr.lt(pr.lengthOf(pr.v('shown')), MAX_CHARS)), [
      pr.set('shown', pr.join(pr.v('shown'), pr.letterOf(pr.v('c'), pr.v('message')))),
    ]),
  ]),
  // first count the lines, so the banner can be scaled to fit the paper
  pr.set('mode', 0), pr.set('lines', 0), ...eachLetter([pr.call('run letter', false)]),
  pr.set('scale', MAX_SCALE), pr.if(pr.gt(pr.mul(pr.v('lines'), MAX_SCALE), WIDTH), [pr.set('scale', pr.div(WIDTH, pr.v('lines')))]),
  // then print
  pr.set('mode', 1), pr.set('lines', 0), pr.set('col', LEFT),
  pr.penColor('#1c2230'), pr.penSize(pr.add(pr.v('scale'), 0.6)),
  ...eachLetter([pr.call('run letter', false)]),
  pr.broadcast('head'),
]);

// ---- Head: the print line moves along the paper -----------------------------------------------------------
const head = p.target();
head.script(head.whenFlag(), [head.show(), head.gotoXY(LEFT, 0)]);
head.script(head.whenReceive('head'), [head.gotoXY(head.add(head.v('col'), 3), 2), head.front()]);

// ---- pictures ---------------------------------------------------------------------------------------------
const backdrop = svg(480, 360, `
  <defs><linearGradient id="floor" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5b6470"/><stop offset="1" stop-color="#3d444e"/></linearGradient></defs>
  <rect width="480" height="360" fill="url(#floor)"/>
  ${Array.from({ length: 10 }, (_, k) => `<line x1="${k * 52}" y1="0" x2="${k * 52 - 40}" y2="360" stroke="#4c545f" stroke-width="2"/>`).join('')}
  <rect x="0" y="34" width="480" height="300" fill="#000" opacity="0.22" transform="translate(3 5)"/>
  <rect x="0" y="34" width="480" height="300" fill="#fbfbf4"/>
  ${Array.from({ length: 16 }, (_, k) => `<rect x="${k * 30 + 10}" y="50" width="15" height="268" fill="#dff0dc" opacity="0.8"/>`).join('')}
  <rect x="0" y="34" width="480" height="16" fill="#f1f1e6"/><rect x="0" y="318" width="480" height="16" fill="#f1f1e6"/>
  ${Array.from({ length: 40 }, (_, k) => `<circle cx="${k * 12 + 6}" cy="42" r="3" fill="#8a9099"/><circle cx="${k * 12 + 6}" cy="326" r="3" fill="#8a9099"/>`).join('')}
  <line x1="0" y1="50" x2="480" y2="50" stroke="#c9c9bb" stroke-dasharray="2 3"/><line x1="0" y1="318" x2="480" y2="318" stroke="#c9c9bb" stroke-dasharray="2 3"/>
  <text x="470" y="352" text-anchor="end" font-family="Sans Serif" font-size="10" fill="#c6ccd4" letter-spacing="2">BANNER · 1980</text>`);
const headArt = svg(14, 290, `
  <rect x="5" y="8" width="4" height="274" fill="#d1495b" opacity="0.28"/>
  <path d="M1 0 L13 0 L7 9 Z" fill="#d1495b"/><path d="M1 290 L13 290 L7 281 Z" fill="#d1495b"/>`);
const { bytes } = await p.write(`${HERE}banner.sb3`, {
  stage: { builder: s, costumes: [p.costume('fanfold paper', backdrop, 240, 180)] },
  sprites: [
    { name: 'Head', builder: head, costumes: [p.costume('print line', headArt, 7, 145)] },
    { name: 'Printer', builder: pr, visible: false, costumes: [p.costume('nib', svg(4, 4, '<circle cx="2" cy="2" r="1.5" fill="#1c2230"/>'), 2, 2)] },
  ],
  monitors: ['bytes read', 'hashes printed'],
  extensions: ['pen'],
  agent: 'BSDGames source museum (banner/make-sb3.mjs)',
});
console.log(`banner.sb3: ${bytes} bytes; ${data.length} font bytes for ${CHARS.length} characters; blocks: Stage ${Object.keys(s.blocks).length}, Printer ${Object.keys(pr.blocks).length}`);
