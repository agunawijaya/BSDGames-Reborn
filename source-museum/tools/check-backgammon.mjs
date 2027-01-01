// Plays backgammon.sb3 in the real Scratch VM against a JavaScript copy of canhit() from odds.c: for every distance
// and random blocked points, the 6 x 6 table, count() and the number of different rolls must match, both as the C is
// written (the combination guard is never true) and with the guard fixed.
//   node tools/check-backgammon.mjs backgammon/backgammon.sb3
import { loadSb3 } from './vm.mjs';
import { MAXD } from '../backgammon/make-sb3.mjs';

const file = process.argv[2] ?? 'backgammon/backgammon.sb3';
const { vm, rt, stage, v, list, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const N = (name) => Number(v(name));

// canhit() for one blot, one hitter d points away and nobody on the bar. blocked[k] (1..d-1, counted from the hitter)
// is 1 when the blot's own side holds that point. As written, (j == b && menstuck == 1) && (j != b && menstuck == 0)
// is never true; fixed, it reads || and the hitter is on the board, so the inner loop runs.
function canhit(d, blocked, fixed) {
  const table = Array.from({ length: 6 }, () => Array(6).fill(0));
  const odds = (r1, r2) => { r1--; if (r2-- === 0) { for (let i = 0; i < 6; i++) { table[i][r1]++; table[r1][i]++; } } else { table[r2][r1]++; table[r1][r2]++; } };
  if (fixed) for (let k = 1; k < d; k++) if (k < 7 && d - k < 7 && (!blocked[d - k] || !blocked[k])) odds(k, d - k);
  if (d < 7) odds(d, 0);
  const flat = table.flat();
  return { flat, total: flat.reduce((a, b) => a + b, 0), rolls: flat.filter((x) => x > 0).length };
}

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Counter, Board`);
vm.greenFlag(); settle();
check(N('d') === 8 && N('rolls') === 0, 'it starts with the blot 8 away, and as written no roll can hit it: 0 of 36');
press('f'); settle();
check(N('rolls') === 5 && N('total') === 10, `fixed, 2-6, 6-2, 3-5, 5-3 and 4-4 hit: ${N('rolls')} rolls, but count() says ${N('total')}: the loop finds each pair twice (k = 2 and k = 6 both give 2 + 6)`);
press('f'); settle();

let cases = 0, bad = 0;
for (let fixed = 0; fixed <= 1; fixed++) for (let d = 1; d <= MAXD; d++) for (let t = 0; t < 6; t++) {
  const blocked = [0, ...Array.from({ length: MAXD }, (_, k) => (k + 1 < d && Math.random() < 0.35 ? 1 : 0))];
  setVar('d', d); setVar('fixed', fixed); setList('blocked', blocked.slice(1, MAXD + 1));
  rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'count' }); settle();
  const want = canhit(d, blocked, fixed);
  cases++;
  if (list('table').join() !== want.flat.join() || N('total') !== want.total || N('rolls') !== want.rolls) bad++;
}
check(bad === 0, `${cases} cases (every distance 1 to 12, random blocks, as written and fixed): the table, count() and the rolls match canhit()`);

// blocks only matter for combinations, and only when both middle points are held
setVar('fixed', 1); setVar('d', 8); press('n'); settle();
vm.postIOData('mouse', { x: 240 + (-214 + 4 * 35), y: 180 - 120, canvasWidth: 480, canvasHeight: 360 });
rt.startHats('event_whenstageclicked'); settle();
check(list('blocked')[3] === 1 && N('rolls') === 4, `clicking point 4 blocks it: 4-4 no longer hits (${N('rolls')} rolls left)`);
setVar('d', 3); press('n'); settle();
const three = canhit(3, [], 1);
check(N('rolls') === 13 && N('rolls') === three.rolls && N('total') === three.total, `3 away, fixed: 11 direct rolls plus 1-2 and 2-1 = ${N('rolls')} different rolls, count() ${N('total')}`);
finish();
