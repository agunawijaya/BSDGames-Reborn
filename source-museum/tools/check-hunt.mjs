// Plays hunt.sb3 in the real Scratch VM and checks every shot against a straight JavaScript copy of
// huntd/shots.c move_normal_shot(): '/' (WALL4) and '\' (WALL5) turn the bullet by table, and each
// mirror flips to the other kind after it is hit.
//   node tools/check-hunt.mjs hunt/hunt.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'hunt/hunt.sb3';
const { vm, rt, stage, v, list, settle, press, check, finish } = await loadSb3(file);
const W = 18, H = 15, LEFT = -192, CELL = 24;
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };

// shots.c, word for word in spirit: faces 1 LEFTS, 2 RIGHT, 3 ABOVE, 4 BELOW
const SLASH = { 1: 4, 2: 3, 3: 2, 4: 1 };     // WALL4 '/'
const BACKSLASH = { 1: 3, 2: 4, 3: 1, 4: 2 }; // WALL5 '\'
const STEP = { 1: [-1, 0], 2: [1, 0], 3: [0, -1], 4: [0, 1] };
function shoot(maze, row, flip) {
  maze = [...maze];
  let x = -1, y = row, dir = 2, steps = 0, bounces = 0;
  const path = [];
  for (;;) {
    x += STEP[dir][0]; y += STEP[dir][1]; steps++;
    if (x < 0 || x >= W || y < 0 || y >= H) break;
    path.push([x, y]);
    const k = y * W + x, cell = maze[k];
    if (cell === 1) { dir = SLASH[dir]; bounces++; if (flip) maze[k] = 2; }
    if (cell === 2) { dir = BACKSLASH[dir]; bounces++; if (flip) maze[k] = 1; }
    if (steps > 300) break;
  }
  return { maze, path, bounces };
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 4, `${file} loads: Stage, Board, Gun, Bullet`);
vm.greenFlag(); settle();
setVar('delay', 0); // keep the bullet's pace, lose the waiting
const maze0 = list('maze');
const mirrors = maze0.filter((c) => c > 0).length;
check(maze0.length === W * H && maze0.every((c) => c >= 0 && c <= 2) && mirrors > 10 && mirrors <= 22,
  `the board is ${W}×${H} with ${mirrors} mirrors`);
check(same(list('slash turns'), [4, 3, 2, 1]) && same(list('backslash turns'), [3, 4, 1, 2]),
  'the two turn tables match shots.c (WALL4 and WALL5)');

// 1. flipping mirrors on: 30 shots from random rows, each compared cell by cell
let ok = true, totalBounces = 0, flipped = 0, why = '';
for (let n = 0; n < 30 && ok; n++) {
  if (n % 10 === 0) { press('r'); settle(); }
  const row = Math.floor(Math.random() * H);
  setVar('row', row);
  const before = list('maze'), want = shoot(before, row, true);
  press(' '); settle();
  const px = list('path x'), py = list('path y');
  if (!same(px, want.path.map((p) => p[0])) || !same(py, want.path.map((p) => p[1]))) { ok = false; why = `path of shot ${n + 1}`; }
  else if (!same(list('maze'), want.maze)) { ok = false; why = `mirrors after shot ${n + 1}`; }
  else if (Number(v('bounces')) !== want.bounces) { ok = false; why = `bounce count of shot ${n + 1}`; }
  totalBounces += want.bounces;
  flipped += before.filter((c, i) => c !== want.maze[i]).length;
}
check(ok, `30 shots follow move_normal_shot() exactly: ${totalBounces} bounces, ${flipped} mirrors flipped${why ? ` (wrong: ${why})` : ''}`);

// 2. the same shot twice takes another road, because the mirrors it hit have turned round
let changed = 0;
for (let n = 0; n < 15; n++) {
  setVar('row', n);
  const a = shoot(list('maze'), n, true), b = shoot(a.maze, n, true);
  if (!same(a.path.flat(), b.path.flat())) changed++;
}
check(changed > 0, `firing the same row twice changes the path in ${changed} of 15 rows (flipped mirrors)`);

// 3. 'f' turns flipping off: the board stays as it is and a shot repeats itself
press('f'); settle();
check(Number(v('flip')) === 0, "'f' turns mirror flipping off");
setVar('row', 3);
const still = list('maze');
press(' '); settle(); const p1 = [...list('path x'), ...list('path y')];
press(' '); settle(); const p2 = [...list('path x'), ...list('path y')];
check(same(list('maze'), still) && same(p1, p2) && same(p1, (() => { const w = shoot(still, 3, false).path; return [...w.map((q) => q[0]), ...w.map((q) => q[1])]; })()),
  'with flipping off, mirrors stay put and the same shot repeats');
press('f'); settle();

// 4. the gun moves with the arrow keys and stops at the edges
setVar('row', 7);
for (let k = 0; k < 20; k++) { press('ArrowUp'); settle(); }
const top = Number(v('row'));
for (let k = 0; k < 20; k++) { press('ArrowDown'); settle(); }
check(top === 0 && Number(v('row')) === H - 1, `arrows aim the gun from row 0 to row ${H - 1}`);

// 5. clicking a square cycles empty -> '/' -> '\' -> empty
const cx = 5, cy = 4, k = cy * W + cx;
const click = () => {
  const sx = LEFT + CELL / 2 + cx * CELL, sy = 180 - CELL / 2 - cy * CELL;
  const at = { x: sx + 240, y: 180 - sy, canvasWidth: 480, canvasHeight: 360 };
  vm.postIOData('mouse', { ...at, isDown: true }); settle();
  vm.postIOData('mouse', { ...at, isDown: false }); settle();
};
const seen = [list('maze')[k]];
for (let n = 0; n < 3; n++) { click(); seen.push(list('maze')[k]); }
check(seen.slice(1).every((c, i) => c === (seen[i] + 1) % 3) && seen[3] === seen[0],
  `clicking a square cycles its mirror (${seen.map((c) => ['·', '/', '\\'][c]).join(' → ')})`);
finish();
