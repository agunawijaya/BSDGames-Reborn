// Builds fish.sb3: Go Fish against BSD fish(6)'s "pro" player. promove() is a list of rules tried in order:
// 1) you asked for a rank it holds: ask you back (it remembers); 2) one time in three: ask for the rank it holds most;
// 3) one time in 1024: peek at your hand (a cheat, really in the code); 4) otherwise a rank it has not asked yet.
// Hands are kept as counts per rank, as in fish.c: comphand[i] = how many of rank i.
//
//   node fish/make-sb3.mjs        -> fish/fish.sb3 (+ fish.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const COL_X = -210, COL_W = 35, COMP_Y = 104, YOU_Y = -104;

const p = createProject();
p.globals('turn', 'r', 'card', 'i', 'max', 'reason', 'busy', 'over', 'peek', 'deck left', 'you books', 'my books', 'again', 'msg', 'log1', 'log2',
  'x', 'y', 'text', 'tx', 'ty', 'j', 'a', 'b', 'tmp', 'left', 'who', 'snapshot', 'pause');
p.lists('deck', 'you', 'comp', 'userasked', 'asked', 'trace');
p.listValues('rank names', RANKS);
p.broadcasts('new game', 'draw', 'computer', 'you asked');

// ---- Stage: the game -------------------------------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('busy', 1), s.set('peek', 0), s.set('pause', 0.8), s.broadcastWait('new game'), s.set('busy', 0)]);
s.script(s.whenKey('n'), [s.if(s.eq(s.v('busy'), 0), [s.set('busy', 1), s.broadcastWait('new game'), s.set('busy', 0)])]);
s.script(s.whenKey('h'), [s.set('peek', s.sub(1, s.v('peek'))), s.broadcastWait('draw')]);
// clicking one of your ranks asks the computer for it
s.script(s.whenStageClicked(), [
  s.if(s.and(s.and(s.eq(s.v('busy'), 0), s.eq(s.v('over'), 0)), s.lt(s.mouseY(), YOU_Y + 40)), [
    s.set('r', s.add(s.round(s.div(s.sub(s.mouseX(), COL_X), COL_W)), 1)),
    s.if(s.and(s.and(s.gt(s.v('r'), 0), s.lt(s.v('r'), 14)), s.and(s.gt(s.item('you', s.v('r')), 0), s.lt(s.item('you', s.v('r')), 4))), [
      s.set('busy', 1), s.broadcastWait('you asked'), s.set('busy', 0),
    ]),
  ]),
]);

// ---- Computer: the game rules, compmove() and promove() ----------------------------------------------------------------
const c = p.target();
const G = c;
c.script(c.whenReceive('you asked'), [c.call('you ask', false)]);
// My Block "check over": fish.c chkwinner(): a player with no cards outside books ends the game
G.script(G.define('check over'), [
  G.set('a', 0), G.set('b', 0), G.set('i', 0),
  G.repeat(13, [G.change('i', 1),
    G.if(G.and(G.gt(G.item('you', G.v('i')), 0), G.lt(G.item('you', G.v('i')), 4)), [G.set('a', 1)]),
    G.if(G.and(G.gt(G.item('comp', G.v('i')), 0), G.lt(G.item('comp', G.v('i')), 4)), [G.set('b', 1)])]),
  G.set('you books', 0), G.set('my books', 0), G.set('i', 0),
  G.repeat(13, [G.change('i', 1), G.if(G.eq(G.item('you', G.v('i')), 4), [G.change('you books', 1)]), G.if(G.eq(G.item('comp', G.v('i')), 4), [G.change('my books', 1)])]),
  G.if(G.or(G.eq(G.v('a'), 0), G.eq(G.v('b'), 0)), [G.set('over', 1)]),
]);
G.script(G.define('log', false), [G.set('log2', G.v('log1')), G.set('log1', G.v('msg'))]);
// My Block "you ask": you asked for rank r
G.script(G.define('you ask', false), [
  G.replace('userasked', G.v('r'), 1), // the computer will remember this
  G.ifElse(G.gt(G.item('comp', G.v('r')), 0), [
    G.set('msg', G.join(G.join('you got my ', G.item('rank names', G.v('r'))), 's. go again')), G.call('log', false),
    G.replace('you', G.v('r'), G.add(G.item('you', G.v('r')), G.item('comp', G.v('r')))), G.replace('comp', G.v('r'), 0),
  ], [
    G.ifElse(G.gt(G.len('deck'), 0), [
      G.set('card', G.item('deck', G.len('deck'))), G.deleteAt('deck', G.len('deck')),
      G.replace('you', G.add(G.v('card'), 1), G.add(G.item('you', G.add(G.v('card'), 1)), 1)),
      G.ifElse(G.eq(G.add(G.v('card'), 1), G.v('r')), [G.set('msg', G.join(G.join('go fish: you drew the ', G.item('rank names', G.v('r'))), '! go again'))],
        [G.set('msg', G.join('go fish: you drew a ', G.item('rank names', G.add(G.v('card'), 1)))), G.set('turn', 'comp')]),
    ], [G.set('msg', 'go fish, but the deck is empty'), G.set('turn', 'comp')]),
    G.call('log', false),
  ]),
  G.call('check over'), G.broadcastWait('draw'),
  G.if(G.and(G.eq(G.v('turn'), 'comp'), G.eq(G.v('over'), 0)), [G.wait(G.v('pause')), G.broadcastWait('computer')]),
]);

const firstHeld = (cond) => [c.set('i', 0), c.set('r', 0), c.repeat(13, [c.change('i', 1), c.if(c.and(c.eq(c.v('r'), 0), cond()), [c.set('r', c.v('i'))])])];
const holds = () => c.and(c.gt(c.item('comp', c.v('i')), 0), c.lt(c.item('comp', c.v('i')), 4)); // held, not a finished book
c.script(c.define('promove'), [
  c.set('snapshot', ''), c.set('i', 0),
  c.repeat(13, [c.change('i', 1), c.set('snapshot', c.join(c.v('snapshot'), c.join(c.join(c.item('comp', c.v('i')), c.item('userasked', c.v('i'))), c.join(c.item('asked', c.v('i')), c.join(c.item('you', c.v('i')), ',')))))]),
  // rule 1: you asked for it earlier, and I have some
  ...firstHeld(() => c.and(c.eq(c.item('userasked', c.v('i')), 1), holds())),
  c.ifElse(c.gt(c.v('r'), 0), [c.replace('userasked', c.v('r'), 0), c.set('reason', 'you asked for these before')], [
    // rule 2: one time in three, the rank I hold most of
    c.ifElse(c.eq(c.rand(0, 2), 1), [
      ...firstHeld(holds), c.set('max', c.v('r')),
      c.set('i', c.v('max')), c.repeat(c.sub(13, c.v('max')), [c.change('i', 1), c.if(c.and(c.lt(c.item('comp', c.v('i')), 4), c.gt(c.item('comp', c.v('i')), c.item('comp', c.v('max')))), [c.set('max', c.v('i'))])]),
      c.set('r', c.v('max')), c.set('reason', 'I have the most of these'),
    ], [
      // rule 3: one time in 1024 (0723 in octal), peek at your hand
      c.if(c.eq(c.rand(0, 1023), 467), [...firstHeld(() => c.and(c.gt(c.item('you', c.v('i')), 0), c.gt(c.item('comp', c.v('i')), 0))), c.if(c.gt(c.v('r'), 0), [c.set('reason', 'I peeked...')])]),
      // rule 4: a rank I hold but have not asked for yet (when all are asked, start over)
      c.if(c.eq(c.v('r'), 0), [
        ...firstHeld(() => c.and(holds(), c.eq(c.item('asked', c.v('i')), 0))),
        c.if(c.eq(c.v('r'), 0), [c.set('i', 0), c.repeat(13, [c.change('i', 1), c.replace('asked', c.v('i'), 0)]), ...firstHeld(() => c.and(holds(), c.eq(c.item('asked', c.v('i')), 0)))]),
        c.set('reason', 'I have not asked for these yet'),
      ]),
    ]),
  ]),
  c.addTo('trace', c.join(c.join(c.v('snapshot'), '|'), c.join(c.v('r'), c.join('|', c.v('reason'))))),
]);
c.script(c.whenReceive('computer'), [
  c.repeatUntil(c.or(c.eq(c.v('turn'), 'you'), c.eq(c.v('over'), 1)), [
    c.call('promove'), c.replace('asked', c.v('r'), 1),
    c.ifElse(c.gt(c.item('you', c.v('r')), 0), [
      c.set('msg', c.join(c.join('I asked for ', c.item('rank names', c.v('r'))), c.join('s and got them (', c.join(c.v('reason'), ')')))),
      c.replace('comp', c.v('r'), c.add(c.item('comp', c.v('r')), c.item('you', c.v('r')))), c.replace('you', c.v('r'), 0),
    ], [
      c.set('msg', c.join(c.join('I asked for ', c.item('rank names', c.v('r'))), c.join('s: go fish (', c.join(c.v('reason'), ')')))),
      c.ifElse(c.gt(c.len('deck'), 0), [
        c.set('card', c.item('deck', c.len('deck'))), c.deleteAt('deck', c.len('deck')),
        c.replace('comp', c.add(c.v('card'), 1), c.add(c.item('comp', c.add(c.v('card'), 1)), 1)),
        c.if(c.not(c.eq(c.add(c.v('card'), 1), c.v('r'))), [c.set('turn', 'you')]),
      ], [c.set('turn', 'you')]),
    ]),
    c.call('log', false), c.call('check over'), c.broadcastWait('draw'), c.wait(c.v('pause')),
  ]),
]);
c.script(c.whenReceive('new game'), [
  c.clear('deck'), c.set('i', 0), c.repeat(52, [c.addTo('deck', c.mod(c.v('i'), 13)), c.change('i', 1)]),
  // shuffle: swap every card with a random one
  c.set('i', 0), c.repeat(52, [c.change('i', 1), c.set('j', c.rand(1, 52)), c.set('tmp', c.item('deck', c.v('i'))), c.replace('deck', c.v('i'), c.item('deck', c.v('j'))), c.replace('deck', c.v('j'), c.v('tmp'))]),
  c.clear('you'), c.clear('comp'), c.clear('userasked'), c.clear('asked'), c.clear('trace'),
  c.repeat(13, [c.addTo('you', 0), c.addTo('comp', 0), c.addTo('userasked', 0), c.addTo('asked', 0)]),
  c.repeat(7, [
    c.set('card', c.item('deck', c.len('deck'))), c.deleteAt('deck', c.len('deck')), c.replace('you', c.add(c.v('card'), 1), c.add(c.item('you', c.add(c.v('card'), 1)), 1)),
    c.set('card', c.item('deck', c.len('deck'))), c.deleteAt('deck', c.len('deck')), c.replace('comp', c.add(c.v('card'), 1), c.add(c.item('comp', c.add(c.v('card'), 1)), 1)),
  ]),
  c.set('turn', 'you'), c.set('over', 0), c.set('log1', 'click one of your ranks to ask for it'), c.set('log2', ''), c.set('reason', ''),
  c.call('check over'), c.broadcastWait('draw'),
]);

// ---- Table ------------------------------------------------------------------------------------------------------------
const t = p.target({ 'col': 0, 'n': 0 });
t.script(t.define('stamp text'), [
  t.set('j', 0),
  t.repeat(t.lengthOf(t.v('text')), [
    t.change('j', 1),
    t.if(t.not(t.eq(t.letterOf(t.v('j'), t.v('text')), ' ')), [t.costumeNumber(t.join('g', t.letterOf(t.v('j'), t.v('text')))), t.gotoXY(t.v('tx'), t.v('ty')), t.stamp()]),
    t.change('tx', 7),
  ]),
]);
const row = (list, y, faceUp) => [
  t.set('col', 0),
  t.repeat(13, [
    t.change('col', 1), t.set('x', t.add(COL_X, t.mul(t.sub(t.v('col'), 1), COL_W))), t.set('n', t.item(list, t.v('col'))),
    t.ifElse(t.eq(t.v('n'), 4), [t.costume('book'), t.gotoXY(t.v('x'), y), t.stamp()], [
      t.ifElse(t.eq(t.v('n'), 0), [t.costume('slot'), t.gotoXY(t.v('x'), y), t.stamp()], [
        faceUp ? t.costumeNumber(t.join('face ', t.v('col'))) : t.ifElse(t.eq(t.v('peek'), 1), [t.costumeNumber(t.join('face ', t.v('col')))], [t.costume('back')]),
        t.gotoXY(t.v('x'), y), t.stamp(),
        t.set('text', t.join('x', t.v('n'))), t.set('tx', t.sub(t.v('x'), 6)), t.set('ty', t.sub(y, 32)), t.call('stamp text'),
      ]),
    ]),
  ]),
];
t.script(t.whenFlag(), [t.hide()]);
t.script(t.whenReceive('draw'), [t.call('draw')]);
t.script(t.define('draw'), [
  t.clearPen(),
  // my hand: face down in a fan, so its layout gives nothing away; with h (peek) in rank columns like yours
  t.ifElse(t.eq(t.v('peek'), 1), [...row('comp', COMP_Y, false)], [
    t.set('n', 0), t.set('col', 0),
    t.repeat(13, [t.change('col', 1), t.if(t.lt(t.item('comp', t.v('col')), 4), [t.change('n', t.item('comp', t.v('col')))])]),
    t.set('col', 0), t.costume('back'),
    t.repeat(t.v('n'), [t.gotoXY(t.add(-196, t.mul(t.v('col'), 16)), COMP_Y), t.stamp(), t.change('col', 1)]),
    t.set('text', t.join(t.v('n'), ' cards')), t.set('tx', t.add(-180, t.mul(t.v('col'), 16))), t.set('ty', COMP_Y), t.call('stamp text'),
    t.set('col', 0), t.set('x', 150),
    t.repeat(13, [t.change('col', 1), t.if(t.eq(t.item('comp', t.v('col')), 4), [t.costume('book'), t.gotoXY(t.v('x'), COMP_Y), t.stamp(), t.change('x', 12)])]),
  ]),
  ...row('you', YOU_Y, true),
  t.set('text', t.join(t.join('my books ', t.v('my books')), t.join('   your books ', t.v('you books')))), t.set('tx', -214), t.set('ty', 34), t.call('stamp text'),
  t.set('text', t.join('deck ', t.len('deck'))), t.set('tx', 150), t.set('ty', 34), t.call('stamp text'),
  t.set('text', t.v('log1')), t.set('tx', -214), t.set('ty', 6), t.call('stamp text'),
  t.set('text', t.v('log2')), t.set('tx', -214), t.set('ty', -14), t.call('stamp text'),
  t.if(t.eq(t.v('over'), 1), [
    t.ifElse(t.gt(t.v('you books'), t.v('my books')), [t.set('text', 'game over: you win! n: new game')], [
      t.ifElse(t.eq(t.v('you books'), t.v('my books')), [t.set('text', 'game over: a tie. n: new game')], [t.set('text', 'game over: I win! n: new game')]),
    ]),
    t.set('tx', -214), t.set('ty', -40), t.call('stamp text'),
  ]),
]);

// ---- pictures ---------------------------------------------------------------------------------------------
const mini = (r) => { const red = r % 2 === 1; const ink = red ? '#c0392b' : '#1d2433'; return svg(32, 44, `<rect x="1" y="1" width="30" height="42" rx="4" fill="#fffdf8" stroke="#b9b3a5"/><text x="16" y="28" text-anchor="middle" font-family="Serif" font-weight="bold" font-size="${RANKS[r].length > 1 ? 14 : 17}" fill="${ink}">${RANKS[r]}</text>`); };
const back = svg(32, 44, `<rect x="1" y="1" width="30" height="42" rx="4" fill="#27436b" stroke="#1a2d48"/><rect x="4" y="4" width="24" height="36" rx="3" fill="none" stroke="#8fb0d8" stroke-width="1"/><path d="M8 10 L24 34 M24 10 L8 34" stroke="#8fb0d8" stroke-width="0.8" opacity="0.6"/>`);
const book = svg(32, 44, `<rect x="1" y="1" width="30" height="42" rx="4" fill="#ffd166" stroke="#c98b00"/><text x="16" y="26" text-anchor="middle" font-family="Sans Serif" font-weight="bold" font-size="9" fill="#5a3d00">BOOK</text>`);
const slot = svg(32, 44, `<rect x="2" y="2" width="28" height="40" rx="4" fill="none" stroke="#ffffff" stroke-opacity="0.18" stroke-dasharray="3 3"/>`);
const CH = [...'abcdefghijklmnopqrstuvwxyzAJQKI0123456789!:.,()\''];
const glyph = (ch) => svg(8, 14, `<text x="4" y="10.5" text-anchor="middle" font-family="Sans Serif" font-size="11" fill="#f1f6ef">${ch === "'" ? '&#39;' : ch}</text>`);
const backdrop = svg(480, 360, `
  <defs><radialGradient id="felt" cx="50%" cy="50%" r="75%"><stop offset="0" stop-color="#2b6d8a"/><stop offset="1" stop-color="#143447"/></radialGradient></defs>
  <rect width="480" height="360" fill="url(#felt)"/>
  <text x="14" y="22" font-family="Sans Serif" font-size="9" fill="#bcd6e4" letter-spacing="1.5">MY HAND (h: PEEK)</text>
  <text x="14" y="332" font-family="Sans Serif" font-size="9" fill="#bcd6e4" letter-spacing="1.5">YOUR HAND: CLICK A RANK TO ASK FOR IT</text>
  <rect x="8" y="132" width="464" height="96" rx="8" fill="#0d2230" fill-opacity="0.6"/>`);
const { bytes } = await p.write(`${HERE}fish.sb3`, {
  stage: { builder: s, costumes: [p.costume('card table', backdrop, 240, 180)] },
  sprites: [
    { name: 'Computer', builder: c, visible: false, costumes: [p.costume('blank', svg(2, 2, ''), 1, 1)] },
    { name: 'Table', builder: t, visible: false, costumes: [...RANKS.map((_, r) => p.costume('face ' + (r + 1), mini(r), 16, 22)), p.costume('back', back, 16, 22), p.costume('book', book, 16, 22), p.costume('slot', slot, 16, 22), ...CH.map((ch) => p.costume('g' + ch, glyph(ch), 4, 7))] },
  ],
  monitors: [],
  extensions: ['pen'],
  agent: 'BSDGames source museum (fish/make-sb3.mjs)',
});
console.log(`fish.sb3: ${bytes} bytes; blocks: Stage ${Object.keys(s.blocks).length}, Computer ${Object.keys(c.blocks).length}, Table ${Object.keys(t.blocks).length}`);
