// Builds robots.sb3: BSD robots(6) as a Scratch 3 project, written as code so it can be rebuilt,
// diffed and checked. The rules follow robots' move_robs.c: every robot steps one cell toward you
// on each axis (the two-line "sign" AI), then any robot sharing a cell with another robot or a
// scrap heap is wrecked. The board is 20 x 15 cells (the original is 60 x 23) so a child can see it.
//
//   node robots/make-sb3.mjs        -> robots/robots.sb3 (+ robots.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg, boardSvg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const W = 20, H = 15, CELL = 24;
const MAX_ROBOTS = 40, ROBOTS_PER_LEVEL = 5;

const p = createProject();
p.globals('level', 'score', 'px', 'py', 'dx', 'dy', 'alive', 'busy', 'gameover', 'i', 'j', 'hit', 'n', 'cx', 'cy');
p.lists('robot x', 'robot y', 'robot alive');
p.broadcasts('new level', 'spawn', 'draw', 'turn', 'try move', 'caught');
const xOf = (b, col) => b.add(-240 + CELL / 2, b.mul(col, CELL));
const yOf = (b, row) => b.sub(180 - CELL / 2, b.mul(row, CELL));

// ---- Stage: the rules ---------------------------------------------------------------------------
const s = p.target();
s.script(s.whenFlag(), [s.set('level', 1), s.set('score', 0), s.set('gameover', 0), s.set('busy', 1), s.broadcast('new level')]);

// make_level.c: min(level x 10, 40) robots (here level x 5), never on your cell
s.script(s.whenReceive('new level'), [
  s.set('busy', 1),
  s.clear('robot x'), s.clear('robot y'), s.clear('robot alive'),
  s.set('px', s.rand(0, W - 1)), s.set('py', s.rand(0, H - 1)),
  s.set('n', s.mul(s.v('level'), ROBOTS_PER_LEVEL)),
  s.if(s.gt(s.v('n'), MAX_ROBOTS), [s.set('n', MAX_ROBOTS)]),
  s.repeat(s.v('n'), [
    // make_level.c only uses empty cells: not yours, and not another robot's
    s.set('hit', 1),
    s.repeatUntil(s.eq(s.v('hit'), 0), [
      s.set('cx', s.rand(0, W - 1)), s.set('cy', s.rand(0, H - 1)),
      s.set('hit', 0),
      s.if(s.and(s.eq(s.v('cx'), s.v('px')), s.eq(s.v('cy'), s.v('py'))), [s.set('hit', 1)]),
      s.set('j', 0),
      s.repeat(s.len('robot x'), [
        s.change('j', 1),
        s.if(s.and(s.eq(s.item('robot x', s.v('j')), s.v('cx')), s.eq(s.item('robot y', s.v('j')), s.v('cy'))), [s.set('hit', 1)]),
      ]),
    ]),
    s.addTo('robot x', s.v('cx')), s.addTo('robot y', s.v('cy')), s.addTo('robot alive', 1),
  ]),
  s.set('alive', s.len('robot x')),
  s.broadcastWait('spawn'),
  s.broadcastWait('draw'),
  s.set('busy', 0),
]);

const forEachRobot = (counter, body) => [s.set(counter, 0), s.repeat(s.len('robot x'), [s.change(counter, 1), ...body])];
const at = (list, counter) => s.item(list, s.v(counter));
const isAlive = (counter) => s.eq(at('robot alive', counter), 1);

s.script(s.whenReceive('turn'), [
  // you stepped onto a robot or a heap
  ...forEachRobot('i', [
    s.if(s.and(s.eq(at('robot x', 'i'), s.v('px')), s.eq(at('robot y', 'i'), s.v('py'))), [s.set('gameover', 1)]),
  ]),
  s.if(s.eq(s.v('gameover'), 0), [
    // move_robs.c, first pass: every live robot takes one step toward you on each axis
    ...forEachRobot('i', [
      s.if(isAlive('i'), [
        s.if(s.lt(at('robot x', 'i'), s.v('px')), [s.replace('robot x', s.v('i'), s.add(at('robot x', 'i'), 1))]),
        s.if(s.gt(at('robot x', 'i'), s.v('px')), [s.replace('robot x', s.v('i'), s.sub(at('robot x', 'i'), 1))]),
        s.if(s.lt(at('robot y', 'i'), s.v('py')), [s.replace('robot y', s.v('i'), s.add(at('robot y', 'i'), 1))]),
        s.if(s.gt(at('robot y', 'i'), s.v('py')), [s.replace('robot y', s.v('i'), s.sub(at('robot y', 'i'), 1))]),
      ]),
    ]),
    // second pass: a robot on your cell catches you; robots sharing a cell become scrap
    ...forEachRobot('i', [
      s.if(isAlive('i'), [
        s.if(s.and(s.eq(at('robot x', 'i'), s.v('px')), s.eq(at('robot y', 'i'), s.v('py'))), [s.set('gameover', 1)]),
        s.set('hit', 0),
        ...forEachRobot('j', [
          s.if(s.and(s.not(s.eq(s.v('j'), s.v('i'))), s.and(s.eq(at('robot x', 'j'), at('robot x', 'i')), s.eq(at('robot y', 'j'), at('robot y', 'i')))), [
            s.set('hit', 1),
            s.if(isAlive('j'), [s.replace('robot alive', s.v('j'), 0), s.change('score', 10), s.change('alive', -1)]),
          ]),
        ]),
        s.if(s.eq(s.v('hit'), 1), [s.replace('robot alive', s.v('i'), 0), s.change('score', 10), s.change('alive', -1)]),
      ]),
    ]),
  ]),
  s.broadcastWait('draw'),
  s.ifElse(s.eq(s.v('gameover'), 1), [s.broadcast('caught')], [
    s.ifElse(s.eq(s.v('alive'), 0), [s.change('level', 1), s.broadcast('new level')], [s.set('busy', 0)]),
  ]),
]);

// ---- You: the keys ------------------------------------------------------------------------------
const y = p.target();
y.script(y.whenFlag(), [y.show(), y.front(), y.say('')]);
y.script(y.whenReceive('draw'), [y.gotoXY(xOf(y, y.v('px')), yOf(y, y.v('py')))]);
y.script(y.whenReceive('caught'), [y.say('AARRrrgghhhh....')]);
const moves = [['h', -1, 0], ['l', 1, 0], ['k', 0, -1], ['j', 0, 1], ['y', -1, -1], ['u', 1, -1], ['b', -1, 1], ['n', 1, 1],
  ['left arrow', -1, 0], ['right arrow', 1, 0], ['up arrow', 0, -1], ['down arrow', 0, 1], ['space', 0, 0]];
for (const [key, dx, dy] of moves) y.script(y.whenKey(key), [y.set('dx', dx), y.set('dy', dy), y.broadcast('try move')]);
const ready = () => y.and(y.eq(y.v('busy'), 0), y.eq(y.v('gameover'), 0));
const inside = (pos, d, size) => y.and(y.gt(y.add(y.v(pos), y.v(d)), -1), y.lt(y.add(y.v(pos), y.v(d)), size));
y.script(y.whenReceive('try move'), [
  y.if(y.and(ready(), y.and(inside('px', 'dx', W), inside('py', 'dy', H))), [
    y.set('busy', 1), y.change('px', y.v('dx')), y.change('py', y.v('dy')), y.broadcast('turn'),
  ]),
]);
// t: teleport to a random cell (it may be next to a robot, as in the original)
y.script(y.whenKey('t'), [
  y.if(ready(), [y.set('busy', 1), y.say(''), y.set('px', y.rand(0, W - 1)), y.set('py', y.rand(0, H - 1)), y.broadcast('turn')]),
]);

// ---- Robot: one clone per robot, drawn from the lists ---------------------------------------------
const r = p.target({ me: 0 });
r.script(r.whenFlag(), [r.hide(), r.set('me', 0)]);
r.script(r.whenReceive('new level'), [r.if(r.gt(r.v('me'), 0), [r.deleteClone()])]);
r.script(r.whenReceive('spawn'), [r.set('me', 0), r.repeat(r.len('robot x'), [r.change('me', 1), r.clone()]), r.set('me', 0)]);
r.script(r.whenClone(), [r.show()]);
r.script(r.whenReceive('draw'), [
  r.if(r.gt(r.v('me'), 0), [
    r.gotoXY(xOf(r, r.item('robot x', r.v('me'))), yOf(r, r.item('robot y', r.v('me')))),
    r.ifElse(r.eq(r.item('robot alive', r.v('me')), 1), [r.costume('robot')], [r.costume('scrap')]),
  ]),
]);

// ---- pictures (SVG; no raster) ---------------------------------------------------------------------
const art = {
  you: svg(24, 24, `<circle cx="12" cy="7" r="4.5" fill="#ffd166" stroke="#7a4f00" stroke-width="1"/><path d="M5 22 Q12 10 19 22 Z" fill="#ef476f" stroke="#7a1030" stroke-width="1"/><circle cx="10.5" cy="6.5" r="0.9" fill="#3a2400"/><circle cx="13.5" cy="6.5" r="0.9" fill="#3a2400"/>`),
  robot: svg(24, 24, `<line x1="12" y1="2" x2="12" y2="6" stroke="#9aa5b8" stroke-width="1.5"/><circle cx="12" cy="2.5" r="1.6" fill="#ff5a5a"/><rect x="5" y="6" width="14" height="11" rx="2.5" fill="#b8c2d3" stroke="#4a5568" stroke-width="1"/><rect x="7.5" y="9" width="9" height="4" rx="1.5" fill="#1a202c"/><circle cx="10" cy="11" r="1.2" fill="#ff5a5a"/><circle cx="14" cy="11" r="1.2" fill="#ff5a5a"/><rect x="7" y="17" width="3" height="5" rx="1" fill="#718096"/><rect x="14" y="17" width="3" height="5" rx="1" fill="#718096"/>`),
  scrap: svg(24, 24, `<path d="M2 22 L6 14 L10 17 L13 11 L17 16 L22 22 Z" fill="#6b5a4a" stroke="#3b2f25" stroke-width="1"/><rect x="8" y="15" width="5" height="4" transform="rotate(-20 10 17)" fill="#8d99ae"/><circle cx="16" cy="18" r="1.6" fill="#ff5a5a" opacity="0.6"/><path d="M11 10 l2 -4 l1 4" stroke="#a0aec0" fill="none"/>`),
};
const { bytes } = await p.write(`${HERE}robots.sb3`, {
  stage: { builder: s, costumes: [p.costume('board', boardSvg(W, H, CELL), 240, 180)] },
  sprites: [
    { name: 'Robot', builder: r, costumes: [p.costume('robot', art.robot, 12, 12), p.costume('scrap', art.scrap, 12, 12)], visible: false },
    { name: 'You', builder: y, costumes: [p.costume('you', art.you, 12, 12)] },
  ],
  monitors: ['level', 'score'],
  agent: 'BSDGames source museum (robots/make-sb3.mjs)',
});
const count = (b) => Object.keys(b.blocks).length;
console.log(`robots.sb3: ${bytes} bytes; blocks: stage ${count(s)}, You ${count(y)}, Robot ${count(r)}`);
