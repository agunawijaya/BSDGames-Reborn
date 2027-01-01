// Builds wump.sb3: the heart of BSD wump's cave_init() as an interactive Scratch picture.
// Every room i gets a guaranteed tunnel to room ((i + delta) mod n) + 1. Following those tunnels
// walks round the rooms in steps of (delta + 1); the walk visits every room before coming home
// exactly when gcd(n, delta + 1) = 1, so wump keeps choosing delta until that is true. A "bad"
// delta splits the ring into gcd(n, delta + 1) separate loops: rooms you can never reach.
//
//   node wump/make-sb3.mjs        -> wump/wump.sb3 (+ wump.project.json to read)
import { fileURLToPath } from 'node:url';
import { createProject, svg } from '../tools/sb3.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const ROOMS = 20, MIN_ROOMS = 10, MAX_ROOMS = 30; // wump.c: ROOMS_IN_CAVE 20, MIN_ROOMS_IN_CAVE 10
const RADIUS = 150, CY = -8;

const p = createProject();
p.globals('rooms', 'delta', 'step size', 'gcd', 'loops', 'mode', 'a', 'b', 'r', 'i', 'j', 'link', 'busy');
p.lists('tunnel 1', 'tunnel 2', 'tunnel 3', 'visited');
p.broadcasts('new cave');

const c = p.target();
const angle = (room) => c.mul(c.sub(room, 1), c.div(360, c.v('rooms')));
const rx = (room) => c.mul(RADIUS, c.mathop('sin', angle(room)));
const ry = (room) => c.add(CY, c.mul(RADIUS, c.mathop('cos', angle(room))));
// from/to are functions: every use needs its own reporter block
const line = (from, to) => [c.penUp(), c.gotoXY(rx(from()), ry(from())), c.penDown(), c.gotoXY(rx(to()), ry(to())), c.penUp()];
const forEachRoom = (body) => [c.set('i', 0), c.repeat(c.v('rooms'), [c.change('i', 1), ...body])];

c.script(c.whenFlag(), [c.hide(), c.set('rooms', ROOMS), c.set('mode', 'good'), c.broadcast('new cave')]);
c.script(c.whenKey('space'), [c.if(c.eq(c.v('busy'), 0), [c.set('mode', 'good'), c.broadcast('new cave')])]);
c.script(c.whenKey('b'), [c.if(c.eq(c.v('busy'), 0), [c.set('mode', 'bad'), c.broadcast('new cave')])]);
c.script(c.whenKey('up arrow'), [c.if(c.and(c.eq(c.v('busy'), 0), c.lt(c.v('rooms'), MAX_ROOMS)), [c.change('rooms', 1), c.set('mode', 'good'), c.broadcast('new cave')])]);
c.script(c.whenKey('down arrow'), [c.if(c.and(c.eq(c.v('busy'), 0), c.gt(c.v('rooms'), MIN_ROOMS)), [c.change('rooms', -1), c.set('mode', 'good'), c.broadcast('new cave')])]);

c.script(c.whenReceive('new cave'), [
  c.set('busy', 1), c.say(''),
  // wump.c: do { delta = random() % (room_num - 1) + 1; } while (gcd(room_num, delta + 1) != 1);
  // ("bad" mode looks for the opposite, to show what the rule prevents)
  c.set('gcd', 0),
  c.repeatUntil(c.or(c.and(c.eq(c.v('mode'), 'good'), c.eq(c.v('gcd'), 1)), c.and(c.eq(c.v('mode'), 'bad'), c.gt(c.v('gcd'), 1))), [
    c.set('delta', c.rand(1, c.sub(c.v('rooms'), 1))),
    c.set('step size', c.add(c.v('delta'), 1)),
    // Euclid's gcd (wump.c writes it as a recursive function; a loop does the same)
    c.set('a', c.v('rooms')), c.set('b', c.v('step size')),
    c.repeatUntil(c.eq(c.v('b'), 0), [c.set('r', c.mod(c.v('a'), c.v('b'))), c.set('a', c.v('b')), c.set('b', c.v('r'))]),
    c.set('gcd', c.v('a')),
  ]),
  // the guaranteed tunnels, forward and back
  c.clear('tunnel 1'), c.clear('tunnel 2'), c.clear('tunnel 3'), c.clear('visited'),
  ...forEachRoom([c.addTo('tunnel 1', c.add(c.mod(c.add(c.v('i'), c.v('delta')), c.v('rooms')), 1)), c.addTo('tunnel 2', 0), c.addTo('visited', 0)]),
  ...forEachRoom([c.replace('tunnel 2', c.item('tunnel 1', c.v('i')), c.v('i'))]),
  // one more random tunnel per room (simplified: wump.c also lets some of these point back)
  ...forEachRoom([
    c.set('link', c.v('i')),
    c.repeatUntil(c.not(c.or(c.eq(c.v('link'), c.v('i')), c.or(c.eq(c.v('link'), c.item('tunnel 1', c.v('i'))), c.eq(c.v('link'), c.item('tunnel 2', c.v('i')))))), [
      c.set('link', c.rand(1, c.v('rooms'))),
    ]),
    c.addTo('tunnel 3', c.v('link')),
  ]),
  // count the loops by walking them: start at each unvisited room and follow tunnel 1 home
  c.set('loops', 0),
  ...forEachRoom([
    c.if(c.eq(c.item('visited', c.v('i')), 0), [
      c.change('loops', 1), c.set('j', c.v('i')),
      c.repeatUntil(c.eq(c.item('visited', c.v('j')), 1), [c.replace('visited', c.v('j'), 1), c.set('j', c.item('tunnel 1', c.v('j')))]),
    ]),
  ]),
  // draw: extra tunnels faint, the guaranteed ring bright (red when it broke), rooms on top
  c.clearPen(), c.penSize(2), c.penColor('#4a5878'),
  c.if(c.eq(c.v('mode'), 'good'), [...forEachRoom(line(() => c.v('i'), () => c.item('tunnel 3', c.v('i'))))]),
  c.penSize(4),
  c.ifElse(c.eq(c.v('mode'), 'good'), [c.penColor('#ffd166')], [c.penColor('#ff5a5a')]),
  ...forEachRoom(line(() => c.v('i'), () => c.item('tunnel 1', c.v('i')))),
  c.show(),
  ...forEachRoom([c.costumeNumber(c.v('i')), c.gotoXY(rx(c.v('i')), ry(c.v('i'))), c.stamp()]),
  c.costume('guide'), c.gotoXY(0, CY),
  c.ifElse(c.eq(c.v('loops'), 1),
    [c.say(c.join('One ring through all ', c.join(c.v('rooms'), ' rooms: every room can be reached.')))],
    [c.say(c.join('The ring broke into ', c.join(c.v('loops'), ' loops. Some rooms can never be reached!')))]),
  c.set('busy', 0),
]);

// ---- pictures ---------------------------------------------------------------------------------------
const room = (n) => svg(30, 30, `<circle cx="15" cy="15" r="13" fill="#2a3550" stroke="#ffd166" stroke-width="2"/><text x="15" y="19.5" font-family="Helvetica, Arial, sans-serif" font-size="12" font-weight="bold" text-anchor="middle" fill="#f4f1e8">${n}</text>`);
const backdrop = svg(480, 360, `<rect width="480" height="360" fill="#121a2b"/><circle cx="240" cy="${180 - CY}" r="${RADIUS + 28}" fill="none" stroke="#1f2b45" stroke-width="2" stroke-dasharray="4 6"/><text x="12" y="350" font-family="Helvetica, Arial, sans-serif" font-size="11" fill="#7c8aa8">space: a new cave · b: a bad delta · up/down: rooms (${MIN_ROOMS}-${MAX_ROOMS})</text>`);
const guide = svg(2, 2, '');
const costumes = [];
for (let n = 1; n <= MAX_ROOMS; n++) costumes.push(p.costume(String(n), room(n), 15, 15));
costumes.push(p.costume('guide', guide, 1, 1));
const { bytes } = await p.write(`${HERE}wump.sb3`, {
  stage: { builder: p.target(), costumes: [p.costume('cave', backdrop, 240, 180)] },
  sprites: [{ name: 'Cave', builder: c, costumes, visible: false }],
  monitors: ['rooms', 'delta', 'step size', 'gcd', 'loops'],
  extensions: ['pen'],
  agent: 'BSDGames source museum (wump/make-sb3.mjs)',
});
console.log(`wump.sb3: ${bytes} bytes; blocks: Cave ${Object.keys(c.blocks).length}`);
