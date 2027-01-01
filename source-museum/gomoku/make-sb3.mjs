// Builds gomoku.sb3: the way BSD gomoku(6) looks at the board. A "frame" is any five squares in a row. For each
// empty square the program asks, for each colour: through this square, how many more moves would the best still-open
// frame need? Then, like pickmove(), it finds its own best square and the opponent's best square, and blocks only if
// it has to. (gomoku also combines frames into "combos"; this project keeps to single frames.)
//
//   node gomoku/make-sb3.mjs        -> gomoku/gomoku.sb3 (+ gomoku.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const N = 13;
const CELL = 24, GX = -228 + CELL / 2, GY = 156 - CELL / 2;

const p = createProject();
p.globals('turn', 'winner', 'busy', 'show', 'last', 'sq', 'col', 'row', 'dc', 'dr', 'o', 'k', 'c', 'r', 'own', 'dead', 'need', 'frames', 'me', 'them',
  'best1', 'best2', 'pick', 'reason', 'moves', 'x', 'y', 'text', 'tx', 'ty', 'j', 'count', 'bettr', 'a', 'b', 'd');
p.lists('board', 'need 1', 'need 2', 'frames 1', 'frames 2', 'dirs c', 'dirs r');
p.listValues('dirs c', [1, 0, 1, 1]); p.listValues('dirs r', [0, 1, 1, -1]);
p.broadcasts('new game', 'draw', 'computer', 'place');

// ---- Stage ---------------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('show', 0), s.broadcastWait('new game'), s.set('busy', 0)]);
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('new game'), s.set('busy', 0)])]);
s.script(s.whenKey('v'), [s.set('show', s.sub(1, s.v('show'))), s.broadcastWait('draw')]);
// s: let the computer move for whoever's turn it is (watch it play itself)
s.script(s.whenKey('s'), [s.if(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('winner'), 0)), [s.set('busy', 1), s.broadcastWait('computer'), s.set('busy', 0)])]);
s.script(s.whenStageClicked(), [
  s.if(s.and(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('winner'), 0)), s.eq(s.v('turn'), 1)), [
    s.set('col', s.round(s.div(s.sub(s.mouseX(), GX), CELL))), s.set('row', s.round(s.div(s.sub(GY, s.mouseY()), CELL))),
    s.if(s.and(s.and(s.gt(s.v('col'), -1), s.lt(s.v('col'), N)), s.and(s.gt(s.v('row'), -1), s.lt(s.v('row'), N))), [
      s.if(s.eq(s.item('board', s.add(s.add(s.mul(s.v('row'), N), s.v('col')), 1)), 0), [
        s.set('busy', 1), s.set('pick', s.add(s.add(s.mul(s.v('row'), N), s.v('col')), 1)), s.set('reason', ''), s.broadcastWait('place'),
        s.if(s.eq(s.v('winner'), 0), [s.wait(0.3), s.broadcastWait('computer')]),
        s.set('busy', 0),
      ]),
    ]),
  ]),
]);

// ---- Player: frames, better() and pickmove() -----------------------------------------------------------------------
const g = p.target();
const cell = (c, r) => g.item('board', g.add(g.add(g.mul(r, N), c), 1));
// inside(fc, fr): fc and fr make fresh reporter blocks, because each is needed twice
const inside = (fc, fr) => g.and(g.and(g.gt(fc(), -1), g.lt(fc(), N)), g.and(g.gt(fr(), -1), g.lt(fr(), N)));
// My Block "frames": for every empty square and both colours, the fewest moves any open frame through it would still
// need after playing there (5 = no open frame), and how many open frames pass through it
g.script(g.define('frames'), [
  g.clear('need 1'), g.clear('need 2'), g.clear('frames 1'), g.clear('frames 2'), g.set('sq', 0),
  g.repeat(N * N, [
    g.change('sq', 1), g.addTo('need 1', 9), g.addTo('need 2', 9), g.addTo('frames 1', 0), g.addTo('frames 2', 0),
    g.if(g.eq(g.item('board', g.v('sq')), 0), [
      g.set('col', g.mod(g.sub(g.v('sq'), 1), N)), g.set('row', g.mathop('floor', g.div(g.sub(g.v('sq'), 1), N))),
      g.set('me', 0),
      g.repeat(2, [
        g.change('me', 1), g.set('need', 5), g.set('frames', 0), g.set('d', 0),
        g.repeat(4, [
          g.change('d', 1), g.set('dc', g.item('dirs c', g.v('d'))), g.set('dr', g.item('dirs r', g.v('d'))), g.set('o', 0),
          g.repeat(5, [
            // the frame that starts o squares back from here, in direction d
            g.set('own', 0), g.set('dead', 0), g.set('k', 0),
            g.repeat(5, [
              g.set('c', g.add(g.v('col'), g.mul(g.sub(g.v('k'), g.v('o')), g.v('dc')))), g.set('r', g.add(g.v('row'), g.mul(g.sub(g.v('k'), g.v('o')), g.v('dr')))),
              g.ifElse(inside(() => g.v('c'), () => g.v('r')), [
                g.if(g.eq(cell(g.v('c'), g.v('r')), g.v('me')), [g.change('own', 1)]),
                g.if(g.eq(cell(g.v('c'), g.v('r')), g.sub(3, g.v('me'))), [g.set('dead', 1)]),
              ], [g.set('dead', 1)]),
              g.change('k', 1),
            ]),
            g.if(g.eq(g.v('dead'), 0), [
              g.change('frames', 1),
              g.if(g.lt(g.sub(4, g.v('own')), g.v('need')), [g.set('need', g.sub(4, g.v('own')))]), // 5 - (own + this move)
            ]),
            g.change('o', 1),
          ]),
        ]),
        g.ifElse(g.eq(g.v('me'), 1), [g.replace('need 1', g.v('sq'), g.v('need')), g.replace('frames 1', g.v('sq'), g.v('frames'))],
          [g.replace('need 2', g.v('sq'), g.v('need')), g.replace('frames 2', g.v('sq'), g.v('frames'))]),
      ]),
    ]),
  ]),
]);
// better(a, b) for colour "me": fewer moves needed, then more open frames, then nearer the middle
const betterFor = (list, frames) => [
  g.set('bettr', 0),
  g.ifElse(g.lt(g.item(list, g.v('a')), g.item(list, g.v('b'))), [g.set('bettr', 1)], [
    g.if(g.eq(g.item(list, g.v('a')), g.item(list, g.v('b'))), [
      g.ifElse(g.gt(g.item(frames, g.v('a')), g.item(frames, g.v('b'))), [g.set('bettr', 1)], [
        g.if(g.eq(g.item(frames, g.v('a')), g.item(frames, g.v('b'))), [
          g.if(g.lt(g.add(g.mathop('abs', g.sub(g.mod(g.sub(g.v('a'), 1), N), 6)), g.mathop('abs', g.sub(g.mathop('floor', g.div(g.sub(g.v('a'), 1), N)), 6))),
            g.add(g.mathop('abs', g.sub(g.mod(g.sub(g.v('b'), 1), N), 6)), g.mathop('abs', g.sub(g.mathop('floor', g.div(g.sub(g.v('b'), 1), N)), 6)))), [g.set('bettr', 1)]),
        ]),
      ]),
    ]),
  ]),
];
g.script(g.whenReceive('computer'), [
  // (the frame values were worked out after the last stone was placed)
  // the best square for each colour (sp1 and sp2 in pickmove())
  g.set('best1', 0), g.set('best2', 0), g.set('a', 0),
  g.repeat(N * N, [
    g.change('a', 1),
    g.if(g.eq(g.item('board', g.v('a')), 0), [
      g.ifElse(g.eq(g.v('best1'), 0), [g.set('best1', g.v('a'))], [g.set('b', g.v('best1')), ...betterFor('need 1', 'frames 1'), g.if(g.eq(g.v('bettr'), 1), [g.set('best1', g.v('a'))])]),
      g.ifElse(g.eq(g.v('best2'), 0), [g.set('best2', g.v('a'))], [g.set('b', g.v('best2')), ...betterFor('need 2', 'frames 2'), g.if(g.eq(g.v('bettr'), 1), [g.set('best2', g.v('a'))])]),
    ]),
  ]),
  g.if(g.gt(g.v('best1'), 0), [
    // whose is whose: "us" is the colour to move
    g.ifElse(g.eq(g.v('turn'), 1), [g.set('me', g.v('best1')), g.set('them', g.v('best2')), g.set('own', g.item('need 1', g.v('best1'))), g.set('need', g.item('need 2', g.v('best2')))],
      [g.set('me', g.v('best2')), g.set('them', g.v('best1')), g.set('own', g.item('need 2', g.v('best2'))), g.set('need', g.item('need 1', g.v('best1')))]),
    // block only if we have to: they are one move from a force and we are not closer to winning
    g.ifElse(g.and(g.not(g.gt(g.v('need'), 1)), g.or(g.gt(g.v('own'), 1), g.lt(g.v('need'), g.v('own')))), [
      g.set('pick', g.v('them')), g.set('reason', 'I must block you'),
    ], [
      g.set('pick', g.v('me')),
      g.ifElse(g.eq(g.v('own'), 0), [g.set('reason', 'five in a row')], [g.set('reason', g.join(g.join('my best frame needs ', g.v('own')), ' more'))]),
    ]),
    g.broadcastWait('place'),
  ]),
]);
// placing a stone, then: five in a row through it?
g.script(g.whenReceive('place'), [
  g.replace('board', g.v('pick'), g.v('turn')), g.set('last', g.v('pick')), g.change('moves', 1),
  g.set('col', g.mod(g.sub(g.v('pick'), 1), N)), g.set('row', g.mathop('floor', g.div(g.sub(g.v('pick'), 1), N))), g.set('d', 0),
  g.repeat(4, [
    g.change('d', 1), g.set('dc', g.item('dirs c', g.v('d'))), g.set('dr', g.item('dirs r', g.v('d'))), g.set('count', 1),
    g.set('k', 1), g.repeatUntil(g.not(g.and(inside(() => g.add(g.v('col'), g.mul(g.v('k'), g.v('dc'))), () => g.add(g.v('row'), g.mul(g.v('k'), g.v('dr')))), g.eq(cell(g.add(g.v('col'), g.mul(g.v('k'), g.v('dc'))), g.add(g.v('row'), g.mul(g.v('k'), g.v('dr')))), g.v('turn')))), [g.change('count', 1), g.change('k', 1)]),
    g.set('k', 1), g.repeatUntil(g.not(g.and(inside(() => g.sub(g.v('col'), g.mul(g.v('k'), g.v('dc'))), () => g.sub(g.v('row'), g.mul(g.v('k'), g.v('dr')))), g.eq(cell(g.sub(g.v('col'), g.mul(g.v('k'), g.v('dc'))), g.sub(g.v('row'), g.mul(g.v('k'), g.v('dr')))), g.v('turn')))), [g.change('count', 1), g.change('k', 1)]),
    g.if(g.gt(g.v('count'), 4), [g.set('winner', g.v('turn'))]),
  ]),
  g.if(g.and(g.eq(g.v('winner'), 0), g.eq(g.v('moves'), N * N)), [g.set('winner', 3)]),
  g.set('turn', g.sub(3, g.v('turn'))),
  g.call('frames'), g.broadcastWait('draw'),
]);
g.script(g.whenReceive('new game'), [
  g.clear('board'), g.repeat(N * N, [g.addTo('board', 0)]), g.set('turn', 1), g.set('winner', 0), g.set('moves', 0), g.set('last', 0),
  g.set('reason', 'you are black: click to play'), g.call('frames'), g.broadcastWait('draw'),
]);

// ---- Board ------------------------------------------------------------------------------------------------------------
const b = p.target({ 'at': 0 });
b.script(b.define('stamp text'), [
  b.set('j', 0),
  b.repeat(b.lengthOf(b.v('text')), [
    b.change('j', 1),
    b.if(b.not(b.eq(b.letterOf(b.v('j'), b.v('text')), ' ')), [b.costumeNumber(b.join('g', b.letterOf(b.v('j'), b.v('text')))), b.gotoXY(b.v('tx'), b.v('ty')), b.stamp()]),
    b.change('tx', 7),
  ]),
]);
b.script(b.whenFlag(), [b.hide()]);
b.script(b.whenReceive('draw'), [b.call('draw')]);
b.script(b.define('draw'), [
  b.clearPen(), b.set('at', 0),
  b.repeat(N * N, [
    b.change('at', 1),
    b.set('x', b.add(GX, b.mul(b.mod(b.sub(b.v('at'), 1), N), CELL))), b.set('y', b.sub(GY, b.mul(b.mathop('floor', b.div(b.sub(b.v('at'), 1), N)), CELL))),
    b.ifElse(b.gt(b.item('board', b.v('at')), 0), [
      b.costumeNumber(b.join('stone ', b.item('board', b.v('at')))), b.gotoXY(b.v('x'), b.v('y')), b.stamp(),
      b.if(b.eq(b.v('at'), b.v('last')), [b.costume('last'), b.stamp()]),
    ], [
      // v: how many more moves White's best frame through here would need (3 or fewer: the squares that matter)
      b.if(b.and(b.eq(b.v('show'), 1), b.lt(b.item('need 2', b.v('at')), 4)), [b.costumeNumber(b.join('need ', b.item('need 2', b.v('at')))), b.gotoXY(b.v('x'), b.v('y')), b.stamp()]),
    ]),
  ]),
  b.set('text', b.v('reason')), b.set('tx', 110), b.set('ty', 120), b.call('stamp text'),
  b.set('text', b.join('move ', b.v('moves'))), b.set('tx', 110), b.set('ty', 96), b.call('stamp text'),
  b.if(b.eq(b.v('winner'), 1), [b.set('text', 'black wins!'), b.set('tx', 110), b.set('ty', 64), b.call('stamp text')]),
  b.if(b.eq(b.v('winner'), 2), [b.set('text', 'white wins!'), b.set('tx', 110), b.set('ty', 64), b.call('stamp text')]),
  b.if(b.eq(b.v('winner'), 3), [b.set('text', 'board full: a draw'), b.set('tx', 110), b.set('ty', 64), b.call('stamp text')]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const stone = (black) => svg(22, 22, `<defs><radialGradient id="st" cx="35%" cy="30%" r="70%"><stop offset="0" stop-color="${black ? '#6b6b6b' : '#ffffff'}"/><stop offset="1" stop-color="${black ? '#0d0d0d' : '#cfcac0'}"/></radialGradient></defs><circle cx="11" cy="12" r="10" fill="#000" opacity="0.25"/><circle cx="11" cy="11" r="10" fill="url(#st)" stroke="${black ? '#000' : '#a9a398'}" stroke-width="0.8"/>`);
const last = svg(22, 22, '<circle cx="11" cy="11" r="3.5" fill="#d1495b"/>');
const needMark = (n) => svg(22, 22, `<circle cx="11" cy="11" r="8" fill="${['#d1495b', '#e67e22', '#f1c40f', '#7fb77e', '#8aa0b8'][n]}" opacity="${0.85 - n * 0.13}"/><text x="11" y="15" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="10" fill="#1d1d1d">${n}</text>`);
const CH = [...'abcdefghijklmnopqrstuvwxyzI0123456789!:'];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#fdf6e3">${ch}</text>`);
const lines = Array.from({ length: N }, (_, k) => `<line x1="${24 + k * CELL}" y1="36" x2="${24 + k * CELL}" y2="${36 + (N - 1) * CELL}" stroke="#5b3a1a" stroke-width="1"/><line x1="24" y1="${36 + k * CELL}" x2="${24 + (N - 1) * CELL}" y2="${36 + k * CELL}" stroke="#5b3a1a" stroke-width="1"/>`).join('');
const stars = [[3, 3], [9, 3], [6, 6], [3, 9], [9, 9]].map(([c, r]) => `<circle cx="${24 + c * CELL}" cy="${36 + r * CELL}" r="3" fill="#5b3a1a"/>`).join('');
const backdrop = svg(480, 360, `
  <defs><linearGradient id="wood" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e3b46b"/><stop offset="1" stop-color="#c8924a"/></linearGradient></defs>
  <rect width="480" height="360" fill="#2d2418"/>
  <rect x="6" y="18" width="324" height="324" rx="8" fill="url(#wood)" stroke="#7a5228" stroke-width="3"/>
  ${Array.from({ length: 9 }, (_, k) => `<path d="M6 ${40 + k * 34} q 160 ${k % 2 ? 8 : -8} 324 0" stroke="#b07f3e" stroke-opacity="0.35" fill="none"/>`).join('')}
  ${lines}${stars}
  <rect x="340" y="18" width="132" height="324" rx="8" fill="#1d1710" stroke="#5a4630"/>
  <text x="348" y="306" font-family="Sans Serif" font-size="8" fill="#b9a583">v: white's frame values</text><text x="348" y="330" font-family="Sans Serif" font-size="8" fill="#b9a583">s: the computer moves</text>
  <text x="348" y="318" font-family="Sans Serif" font-size="8" fill="#b9a583">n: new game</text>`);
const { bytes } = await p.write(`${HERE}gomoku.sb3`, {
  stage: { builder: s, costumes: [p.costume('goban', backdrop, 240, 180)] },
  sprites: [
    { name: 'Player', builder: g, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Board', builder: b, visible: false, costumes: [p.costume('stone 1', stone(true), 11, 11), p.costume('stone 2', stone(false), 11, 11), p.costume('last', last, 11, 11), ...[0, 1, 2, 3, 4].map((n) => p.costume('need ' + n, needMark(n), 11, 11)), ...CH.map((c) => p.costume('g' + c, glyph(c), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (gomoku/make-sb3.mjs)',
});
console.log(`gomoku.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Player ${Object.keys(g.blocks).length}, Board ${Object.keys(b.blocks).length}`);
