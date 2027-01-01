// Plays wump.sb3 in the real Scratch VM and checks it against wump.c's cave_init():
// tunnel 1 of room i is ((i + delta) mod n) + 1, tunnel 2 is its back link, good caves have
// gcd(n, delta + 1) = 1 and one ring through every room, bad ones break into exactly gcd loops.
//   node tools/check-wump.mjs wump/wump.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'wump/wump.sb3';
const { vm, rt, v, list, settle, press, check, finish } = await loadSb3(file);
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
function ring() {
  const n = Number(v('rooms')), t1 = list('tunnel 1');
  const seen = new Set();
  let loops = 0;
  for (let i = 1; i <= n; i++) if (!seen.has(i)) { loops++; for (let j = i; !seen.has(j); j = t1[j - 1]) seen.add(j); }
  return loops;
}
function structureOk() {
  const n = Number(v('rooms')), d = Number(v('delta'));
  const t1 = list('tunnel 1'), t2 = list('tunnel 2'), t3 = list('tunnel 3');
  if (t1.length !== n || t2.length !== n || t3.length !== n) return 'list lengths';
  for (let i = 1; i <= n; i++) {
    if (t1[i - 1] !== ((i + d) % n) + 1) return `tunnel 1 of room ${i}`;
    if (t1[t2[i - 1] - 1] !== i) return `back link of room ${i}`;
    const x = t3[i - 1];
    if (x < 1 || x > n || x === i || x === t1[i - 1] || x === t2[i - 1]) return `extra tunnel of room ${i}`;
  }
  return '';
}

check(rt.targets.filter((t) => t.isOriginal).length === 2, `${file} loads: Stage, Cave`);
vm.greenFlag(); settle();
check(Number(v('rooms')) === 20, 'the cave starts with 20 rooms, like wump.c');

let good = 0, goodOk = true, structure = '';
for (let k = 0; k < 25; k++) {
  press(' '); settle();
  const n = Number(v('rooms')), s = Number(v('step size'));
  structure ||= structureOk();
  if (gcd(n, s) !== 1 || Number(v('gcd')) !== 1 || Number(v('loops')) !== 1 || ring() !== 1) goodOk = false;
  good++;
}
check(!structure, `tunnels follow cave_init(): forward ((i + delta) mod n) + 1, back links, a third tunnel${structure ? ` (wrong: ${structure})` : ''}`);
check(goodOk, `${good} new caves: delta always has gcd(n, delta + 1) = 1 and one ring reaches every room`);

let badOk = true, badSeen = [];
for (let k = 0; k < 25; k++) {
  press('b'); settle();
  const n = Number(v('rooms')), s = Number(v('step size')), g = gcd(n, s);
  badSeen.push(g);
  if (g <= 1 || Number(v('loops')) !== g || ring() !== g) badOk = false;
}
check(badOk, `bad deltas break the ring into exactly gcd(n, delta + 1) loops (saw ${[...new Set(badSeen)].sort((a, b) => a - b).join(', ')})`);

for (let k = 0; k < 7; k++) { press('ArrowUp'); settle(); }
const n27 = Number(v('rooms'));
for (let k = 0; k < 30; k++) { press('ArrowDown'); settle(); }
check(n27 === 27 && Number(v('rooms')) === 10, `arrows change the size within ${10}..${30} rooms (27 after 7 ups, ${v('rooms')} at the bottom)`);
check(!structureOk() && Number(v('loops')) === 1, 'a resized cave is still one ring');
finish();
