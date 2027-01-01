// Plays arithmetic.sb3 in the real Scratch VM, answering its questions: a wrong answer must give both numbers
// WRONGPENALTY (5) tickets, getrandom() must use every ticket up exactly once, and the totals must always match.
//   node tools/check-arithmetic.mjs arithmetic/arithmetic.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'arithmetic/arithmetic.sb3';
const { vm, rt, stage, v, list, words, reply, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
let question = null;
rt.on('QUESTION', (q) => { if (q) question = q; });
// run until the project asks something (or finishes); answer with fn(left, right) until it is done
async function drill(answer, onProblem) {
  press(' ');
  for (let guard = 0; guard < 100000; guard++) {
    step();
    if (question) {
      const q = question; question = null;
      onProblem?.(q);
      await reply(String(answer(Number(v('left')), Number(v('right')))));
    } else if (Number(v('busy')) === 0) return;
  }
}
const table = () => words('penalty side').map((s, k) => `${s}:${list('penalty value')[k]}x${list('penalty tickets')[k]}`);
const consistent = () => ['left', 'right'].every((side) => Number(v(`${side} total`)) === words('penalty side').reduce((n, s, k) => n + (s === side ? list('penalty tickets')[k] : 0), 0));

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Teacher, Board`);
vm.greenFlag(); settle();

// one problem, answered wrong once, then right
setVar('problems', 1);
let first = true, L = 0, R = 0;
await drill((l, r) => { if (first) { first = false; L = l; R = r; return l * r + 1; } return l * r; });
check(Number(v('wrong answers')) === 1 && Number(v('right answers')) === 1, `${L} x ${R}: one wrong answer ("What?"), then right`);
check(table().join(' ') === `left:${L}x5 right:${R}x5` && Number(v('left total')) === 5 && Number(v('right total')) === 5,
  `the wrong answer gave ${L} (left) and ${R} (right) 5 tickets each: ${table().join(', ')}`);

// 300 right answers: every ticket is drawn once and used up, and the totals always match the table
setVar('problems', 300); setVar('pause', 0);
let used = 0, lastLeft = 5, lastRight = 5, ok = true;
await drill((l, r) => l * r, () => {
  used += (lastLeft - Number(v('left total'))) + (lastRight - Number(v('right total')));
  lastLeft = Number(v('left total')); lastRight = Number(v('right total'));
  if (!consistent()) ok = false;
});
check(ok, 'at every problem the totals equal the tickets in the table');
check(used === 10 && list('penalty value').length === 0, `over 300 problems the 10 tickets were drawn one at a time and used up (${used} used, table now empty)`);
finish();
