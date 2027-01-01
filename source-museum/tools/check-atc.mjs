// Plays atc.sb3 in the real Scratch VM against a JavaScript copy of atc's update(): every plane's square, heading and
// altitude must match after each tick, planes leaving the grid count as safe, too_close(p1, p2, 1) must end the game
// exactly when the C would, and a new plane may only appear where no plane is within 4 in all three directions.
//   node tools/check-atc.mjs atc/atc.sb3
import { loadSb3 } from './vm.mjs';
import { COLS, ROWS, DX, DY } from '../atc/make-sb3.mjs';

const file = process.argv[2] ?? 'atc/atc.sb3';
const { vm, rt, stage, v, list, words, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const N = (name) => Number(v(name));
const KEYS = ['px', 'py', 'alt', 'dir', 'ndir', 'nalt'];
const read = () => { const L = Object.fromEntries(KEYS.map((k) => [k, list(k)])); return L.px.map((_, i) => ({ x: L.px[i], y: L.py[i], alt: L.alt[i], dir: L.dir[i], ndir: L.ndir[i], nalt: L.nalt[i] })); };
const write = (planes) => { const keys = { px: 'x', py: 'y', alt: 'alt', dir: 'dir', ndir: 'ndir', nalt: 'nalt' }; for (const [k, f] of Object.entries(keys)) setList(k, planes.map((p) => p[f])); setList('pname', planes.map((_, i) => 'ABCDEFGH'[i])); };
const tooClose = (a, b, d) => Math.abs(a.alt - b.alt) <= d && Math.abs(a.x - b.x) <= d && Math.abs(a.y - b.y) <= d;
function update(planes) { // update.c, without fuel, beacons or airports
  for (const p of planes) {
    p.alt += Math.sign(p.nalt - p.alt);
    let diff = p.ndir - p.dir;
    if (diff > 4) diff -= 8; else if (diff < -4) diff += 8;
    diff = Math.max(-2, Math.min(2, diff));
    p.dir = (p.dir + diff + 8) % 8;
    p.x += DX[p.dir]; p.y += DY[p.dir];
  }
  const kept = planes.filter((p) => p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS);
  let lost = false;
  for (let i = 0; i < kept.length; i++) for (let j = i + 1; j < kept.length; j++) if (tooClose(kept[i], kept[j], 1)) lost = true;
  return { kept, safe: planes.length - kept.length, lost };
}
const tick = () => { press('u'); settle(); };
const same = (a, b) => a.length === b.length && a.every((p, i) => ['x', 'y', 'alt', 'dir'].every((k) => p[k] === b[i][k]));

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Radar, Scope`);
vm.greenFlag(); settle(); setVar('running', 0);
check(read().length === 2 && N('selected') === 1, 'a new game starts with two planes, the first one selected');

// 1. movement, turning and climbing, with no new planes: 500 ticks of random orders
setVar('spawn', 1e12);
let ticks = 0, bad = 0, crashes = 0, safe = 0, turnsCapped = 0;
while (ticks < 500) {
  let planes = read();
  if (planes.length === 0 || N('lost') === 1) { press('n'); settle(); setVar('running', 0); continue; }
  for (const p of planes) if (Math.random() < 0.3) { p.ndir = Math.floor(Math.random() * 8); p.nalt = 1 + Math.floor(Math.random() * 9); }
  write(planes);
  for (const p of planes) { let d = Math.abs(p.ndir - p.dir); d = Math.min(d, 8 - d); if (d > 2) turnsCapped++; }
  const safeBefore = N('safe'), want = update(planes.map((p) => ({ ...p })));
  tick(); ticks++;
  const got = read();
  if (!same(got, want.kept) || N('safe') - safeBefore !== want.safe || (N('lost') === 1) !== want.lost) bad++;
  safe += want.safe; if (want.lost) crashes++;
}
check(bad === 0, `500 ticks with random orders: every square, heading and altitude matches update(); ${safe} planes left safely, ${crashes} losses of separation`);
check(turnsCapped > 50, `a plane turns at most 90 degrees a tick, the short way round (${turnsCapped} orders needed more than one tick)`);

// 2. too_close() is a box, not a circle
const meet = (a, b) => { press('n'); settle(); setVar('running', 0); setVar('spawn', 1e12); write([a, b]); tick(); return N('lost'); };
check(meet({ x: 5, y: 5, alt: 5, dir: 2, ndir: 2, nalt: 5 }, { x: 7, y: 5, alt: 6, dir: 6, ndir: 6, nalt: 6 }) === 1, 'head-on in the same square, one level apart: loss of separation');
check(meet({ x: 5, y: 5, alt: 5, dir: 2, ndir: 2, nalt: 5 }, { x: 7, y: 5, alt: 7, dir: 6, ndir: 6, nalt: 7 }) === 0, 'the same square but two levels apart: safe');
check(meet({ x: 5, y: 5, alt: 4, dir: 4, ndir: 4, nalt: 4 }, { x: 6, y: 5, alt: 5, dir: 4, ndir: 4, nalt: 5 }) === 1, 'one square across, one down and one level apart (corner of the box): loss of separation');
check(meet({ x: 5, y: 5, alt: 4, dir: 4, ndir: 4, nalt: 4 }, { x: 7, y: 5, alt: 4, dir: 4, ndir: 4, nalt: 4 }) === 0, 'two squares apart at the same height: safe');

// 3. new planes: at an edge, at 7, flying inwards, never within 4 of another plane
press('n'); settle(); setVar('running', 0); setVar('spawn', 1);
let spawns = 0, badSpawn = 0, most = 0;
for (let t = 0; t < 300; t++) {
  if (N('lost') === 1) { press('n'); settle(); setVar('running', 0); setVar('spawn', 1); }
  const want = update(read());
  tick();
  const got = read();
  most = Math.max(most, got.length);
  if (N('lost') === 1) continue;
  if (got.length === want.kept.length + 1) {
    spawns++;
    const n = got[got.length - 1], inward = n.x === 0 ? 2 : n.x === COLS - 1 ? 6 : n.y === 0 ? 4 : n.y === ROWS - 1 ? 0 : -1;
    if (n.alt !== 7 || n.dir !== inward || want.kept.some((p) => tooClose(p, n, 4)) || !same(got.slice(0, -1), want.kept)) badSpawn++;
  } else if (!same(got, want.kept)) badSpawn++;
}
check(spawns > 20 && badSpawn === 0, `${spawns} new planes: each at an edge, at 7, heading inwards, with no plane within 4 (too_close(p, new, 4))`);
check(most <= 6, `never more than six planes on the scope (most: ${most})`);

// 4. orders from the keyboard go to the selected plane
press('n'); settle(); setVar('running', 0);
const d0 = list('ndir')[0], a0 = list('nalt')[0];
press('ArrowRight'); settle(); press('ArrowRight'); settle(); press('ArrowUp'); settle();
check(list('ndir')[0] === (d0 + 2) % 8 && list('nalt')[0] === Math.min(9, a0 + 1) && words('pname')[0] === 'A', 'arrow keys give plane A a new heading (two points right) and a new altitude');
finish();
