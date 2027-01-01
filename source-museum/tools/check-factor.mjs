// Plays factor.sb3 in the real Scratch VM and checks pr_fact()'s trial division: only primes from the table are
// tried, smallest first, each divided out as often as it goes; what is left past the table is prime.
//   node tools/check-factor.mjs factor/factor.sb3
import { loadSb3 } from './vm.mjs';
import { TABLE } from '../factor/make-sb3.mjs';

const file = process.argv[2] ?? 'factor/factor.sb3';
const { vm, rt, stage, v, list, reply, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
function prFact(n) { // the same loop in JavaScript, counting the primes tested
  let val = n, i = 0, tries = 0; const factors = [];
  while (val !== 1) {
    let found = false;
    while (!found && i < TABLE.length) { tries++; if (val % TABLE[i] === 0) found = true; else i++; }
    if (!found) { factors.push(val); break; }
    while (val % TABLE[i] === 0) { factors.push(TABLE[i]); val /= TABLE[i]; }
  }
  return { factors, tries };
}
const isPrime = (n) => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1; };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const agrees = (n) => { const w = prFact(n); return same(list('factors'), w.factors) && Number(v('tries')) === w.tries; };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Divider, Board`);
vm.greenFlag(); step(1); setVar('slow', 0); // after the flag script has set slow = 1
{ const end = Date.now() + 8000; while (Date.now() < end && Number(v('busy')) !== 0) step(); } // its first pause runs in real time
check(agrees(360) && list('factors').join(' ') === '2 2 2 3 3 5', `the flag factors 360: ${list('factors').join(' ')}, ${v('tries')} primes tried`);
check(same(list('tree values'), [360, 180, 90, 45, 15, 5, 1]) && same(list('tree leaves'), [2, 2, 2, 3, 3, 5]), 'the tree: 360 → 180 → 90 → 45 → 15 → 5 → 1, dropping 2 2 2 3 3 5');

const bad = [];
for (const n of [2, 97, 101, 9973, 8192, 9999, 7919, 1024, 30, 49, 9409]) {
  press('t'); await reply(String(n)); settle(20000);
  if (!agrees(n)) bad.push(`${n} -> ${list('factors').join(' ')} (${v('tries')})`);
}
check(!bad.length, `typed numbers agree with pr_fact(): 2, 97, 101 (past the table), 9973, 8192, 9999 = 3·3·11·101, 7919, ...${bad.length ? ` (wrong: ${bad.join('; ')})` : ''}`);

let wrong = 0, allPrime = true;
for (let k = 0; k < 40; k++) {
  press('r'); settle(20000);
  const n = Number(v('n'));
  if (!agrees(n) || list('factors').reduce((a, b) => a * b, 1) !== n) wrong++;
  if (!list('factors').every(isPrime)) allPrime = false;
}
check(!wrong && allPrime, "'r': 40 random numbers split into primes that multiply back to the number");
press('t'); await reply('1'); settle();
check(Number(v('n')) !== 1, 'numbers below 2 are refused');
finish();
