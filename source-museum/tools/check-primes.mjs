// Plays primes.sb3 in the real Scratch VM and checks it against a plain JavaScript sieve over the odd
// numbers 1..359: each round picks the next prime, crosses out its odd multiples from p² in steps of
// p cells, and the survivors are exactly the primes.
//   node tools/check-primes.mjs primes/primes.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'primes/primes.sb3';
const N = 180, LAST = 2 * N - 1;
let api;
api = await loadSb3(file, { doneWhen: () => Number(api.v('busy')) === 0 && Number(api.v('auto')) === 0 });
const { vm, rt, stage, v, list, settle, press, check, finish } = api;
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 2, `${file} loads: Stage, Sieve`);
vm.greenFlag(); settle(); setVar('delay', 0);
let mine = list('table');
check(mine.length === N && mine[0] === 0 && mine.slice(1).every((c) => c === 1), `the table holds the ${N} odd numbers 1..${LAST}; only 1 starts crossed out`);

// round by round against the same sieve written in JavaScript
const want = Array(N).fill(1); want[0] = 0;
let ok = true, why = '', factors = [];
for (let f = 3; f * f <= LAST; f += 2) {
  if (!want[(f - 1) / 2]) continue;
  let fresh = 0;
  for (let q = (f * f - 1) / 2; q < N; q += f) if (want[q]) { want[q] = 0; fresh++; }
  const before = Number(v('crossed out'));
  press(' '); settle();
  factors.push(Number(v('factor')));
  if (Number(v('factor')) !== f) { ok = false; why = `round ${factors.length} used ${v('factor')}, expected ${f}`; break; }
  if (!same(list('table'), want)) { ok = false; why = `table after crossing out ${f}`; break; }
  if (Number(v('crossed out')) - before !== fresh) { ok = false; why = `count for ${f}`; break; }
}
check(ok, `each round picks the next prime and crosses out its odd multiples from p² (${factors.join(', ')})${why ? ` (wrong: ${why})` : ''}`);

press(' '); settle();
const primes = list('table').map((c, k) => (c ? 2 * k + 1 : 0)).filter(Boolean);
const real = []; for (let n = 3; n <= LAST; n += 2) if (isPrime(n)) real.push(n);
check(Number(v('done')) === 1 && same(primes, real), `once factor² passes ${LAST}, the survivors are exactly the odd primes`);
check(Number(v('primes found')) === 72, `primes found = ${v('primes found')} (with 2: there are 72 primes up to ${LAST})`);
check(Number(v('crossed out')) === N - 1 - real.length, `every odd composite is crossed out exactly once (${v('crossed out')})`);

const frozen = list('table');
press(' '); settle();
check(same(list('table'), frozen) && Number(v('done')) === 1, 'space after the end changes nothing');

press('r'); settle();
check(Number(v('done')) === 0 && Number(v('crossed out')) === 0 && list('table').slice(1).every((c) => c === 1), "'r' starts again with a fresh table");
setVar('delay', 0);
press('a'); settle();
check(Number(v('done')) === 1 && Number(v('primes found')) === 72 && Number(v('round')) === 6, `'a' runs all ${v('round')} rounds on its own and finds 72 primes`);
finish();
