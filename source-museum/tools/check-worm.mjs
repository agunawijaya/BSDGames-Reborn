// Plays worm.sb3 in the real Scratch VM and checks it against worm.c's process():
// a step changes exactly two squares (new head in, old tail out) unless the worm is growing,
// eating n adds n to `growing` and `growing` to the score, the next n steps keep their tail,
// walls and the worm's own body are fatal, and a second without a key takes a step by itself.
//   node tools/check-worm.mjs worm/worm.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'worm/worm.sb3';
const { vm, rt, v, list, step, settle, press, check, finish } = await loadSb3(file, {
  doneWhen: () => Number(vm.runtime.getTargetForStage().lookupVariableByNameAndType('busy', '').value) === 0 || Number(vm.runtime.getTargetForStage().lookupVariableByNameAndType('crashed', '').value) === 1,
});
const W = 20, H = 15;
const clock = rt.ioDevices.clock;
const body = () => list('worm x').map((x, k) => [x, list('worm y')[k]]);
const head = () => body().at(-1);

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Goody, Worm`);
clock.pause(); // no automatic steps while we drive it key by key
vm.greenFlag(); settle();
check(body().length === 8, `the worm starts as a head and 7 body squares, like worm.c (has ${body().length})`);

// one ordinary step: the body does not move; the tail square leaves, a head square arrives
const before = body();
press('l'); settle();
const after = body();
const expect = [...before.slice(1), [before.at(-1)[0] + 1, before.at(-1)[1]]];
check(Number(v('growing')) > 0 || JSON.stringify(after) === JSON.stringify(expect), 'a step = drop the tail square + add one head square; the rest of the body stays put');

// steer to the food and watch the growth
const DIRS = { h: [-1, 0], l: [1, 0], k: [0, -1], j: [0, 1] };
function choose() {
  const [hx, hy] = head(), gx = Number(v('gx')), gy = Number(v('gy'));
  const growing = Number(v('growing')) > 0;
  const occupied = body().slice(growing ? 0 : 1);
  return Object.entries(DIRS)
    .map(([key, [dx, dy]]) => ({ key, x: hx + dx, y: hy + dy }))
    .filter(({ x, y }) => x >= 0 && x < W && y >= 0 && y < H && !occupied.some(([bx, by]) => bx === x && by === y))
    .sort((a, b) => Math.abs(a.x - gx) + Math.abs(a.y - gy) - (Math.abs(b.x - gx) + Math.abs(b.y - gy)))[0]?.key;
}
let eats = 0, growthOk = true, scoreOk = true, stepsOk = true, goodyOk = true;
for (let t = 0; t < 900 && eats < 6 && Number(v('crashed')) === 0; t++) {
  const key = choose();
  if (!key) break;
  const value = Number(v('gvalue')), g0 = Number(v('growing')), s0 = Number(v('score')), len0 = body().length;
  const willEat = (() => { const [hx, hy] = head(); const [dx, dy] = DIRS[key]; return hx + dx === Number(v('gx')) && hy + dy === Number(v('gy')); })();
  press(key); settle();
  const len1 = body().length;
  if (g0 > 0 && len1 !== len0 + 1) stepsOk = false; // growing: the tail is kept
  if (g0 === 0 && !willEat && len1 !== len0) stepsOk = false;
  if (willEat) {
    eats++;
    const expectGrowing = (g0 > 0 ? g0 - 1 : 0) + value;
    if (Number(v('growing')) !== expectGrowing) growthOk = false;
    if (Number(v('score')) !== s0 + expectGrowing) scoreOk = false;
    if (body().some(([x, y]) => x === Number(v('gx')) && y === Number(v('gy')))) goodyOk = false;
  }
}
check(eats >= 3, `the worm finds and eats the digits (${eats} eaten)`);
check(growthOk, 'eating n adds n to growing');
check(scoreOk, 'the score goes up by growing after a meal (worm.c: score += growing)');
check(stepsOk, 'while growing every step keeps its tail (length +1); otherwise the length stays the same');
check(goodyOk, 'a new digit never appears on the worm');

// walls are fatal
vm.greenFlag(); settle();
for (let t = 0; t < 20 && Number(v('crashed')) === 0; t++) { press('k'); settle(); }
check(Number(v('crashed')) === 1, 'running into the top wall ends the game');
const frozen = JSON.stringify(body());
press('j'); settle();
check(JSON.stringify(body()) === frozen, 'after a crash the keys do nothing');

// turning back into yourself is fatal too
vm.greenFlag(); settle();
press('h'); settle();
check(Number(v('crashed')) === 1, 'turning straight back into your own body ends the game');

// alarm(1): a second without a key moves the worm by itself
vm.greenFlag(); settle();
const start = head();
clock.resume();
const t0 = Date.now();
while (Date.now() - t0 < 1600) step();
clock.pause();
check(head()[0] > start[0], `with no key for a second, the worm steps on its own (head ${start} -> ${head()})`);
finish();
