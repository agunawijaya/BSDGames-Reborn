// Plays cribbage.sb3 in the real Scratch VM and checks fifteens(): the "ways to make" table must match cribbage's
// score.c run in JavaScript, and its answer must match the slow count over all 31 sets.
//   node tools/check-cribbage.mjs cribbage/cribbage.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'cribbage/cribbage.sb3';
const { vm, rt, stage, v, list, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const value = (rank) => Math.min(rank + 1, 10);
function fifteens(ranks) { // score.c, with value-indexed arrays
  const sums = Array(16).fill(0), nsums = Array(16).fill(0);
  for (const r of ranks) {
    const c = value(r);
    nsums[c]++;
    for (let v = 1; c + v <= 15; v++) nsums[c + v] += sums[v];
    for (let k = 1; k <= 15; k++) sums[k] = nsums[k];
  }
  return sums.slice(1);
}
const slow = (ranks) => { let n = 0; for (let m = 1; m < 32; m++) { let t = 0; for (let k = 0; k < 5; k++) if (m >> k & 1) t += value(ranks[k]); if (t === 15) n++; } return n; };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Counter, Table`);
vm.greenFlag(); step(1); setVar('slow', 0); // after the flag script has set slow = 1
{ const end = Date.now() + 8000; while (Date.now() < end && Number(v('busy')) !== 0) step(); } // its first pause runs in real time
check(same(list('sums'), fifteens([4, 4, 4, 10, 4])) && Number(v('fifteens')) === 8, `5 5 5 J + 5: ${v('fifteens')} fifteens, 16 points (the best hand in cribbage)`);

let bad = 0, agree = 0, max = 0;
for (let k = 0; k < 60; k++) {
  press(' '); settle(20000);
  const ranks = list('hand rank');
  if (!same(list('sums'), fifteens(ranks))) bad++;
  if (Number(v('fifteens')) === slow(ranks) && list('found').length === slow(ranks)) agree++;
  max = Math.max(max, Number(v('fifteens')));
}
check(bad === 0, '60 random hands: the whole ways-to-make table matches score.c after every hand');
check(agree === 60, `and the table's answer always equals the slow count over all 31 sets (most fifteens seen: ${max})`);
check(new Set(list('dealt')).size === 5, 'each deal has five different cards');
finish();
