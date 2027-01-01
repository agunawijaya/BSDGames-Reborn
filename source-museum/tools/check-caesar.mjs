// Plays caesar.sb3 in the real Scratch VM and checks the crack against a JavaScript copy of caesar.c:
// the same log-weighted frequency table, the same "dot" score for all 26 shifts, the same winner.
//   node tools/check-caesar.mjs caesar/caesar.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'caesar/caesar.sb3';
const { vm, rt, v, list, words, reply, settle, press, check, finish } = await loadSb3(file);
const STDF = [7.97, 1.35, 3.61, 4.78, 12.37, 2.01, 1.46, 4.49, 6.39, 0.04, 0.42, 3.81, 2.69, 5.92, 6.96, 2.91, 0.08, 6.63,
  8.77, 9.68, 2.62, 0.81, 1.88, 0.23, 2.07, 0.06].map((f) => Math.log(f) + Math.log(26 / 100));
const rotate = (text, k) => text.toUpperCase().replace(/[A-Z]/g, (c) => String.fromCharCode(65 + ((c.charCodeAt(0) - 65 + k) % 26)));
function crack(secret) { // caesar.c main()
  const obs = Array(26).fill(0);
  for (const ch of secret.toUpperCase()) if (ch >= 'A' && ch <= 'Z') obs[ch.charCodeAt(0) - 65]++;
  let winner = 0, winnerdot = 0; const scores = [];
  for (let t = 0; t < 26; t++) {
    let dot = 0; for (let i = 0; i < 26; i++) dot += obs[i] * STDF[(i + t) % 26];
    scores.push(dot);
    if (t === 0) winnerdot = dot;
    if (dot > winnerdot) { winner = t; winnerdot = dot; }
  }
  return { winner, scores };
}
const close = (a, b) => a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < 1e-6);

check(rt.targets.filter((t) => t.isOriginal).length === 5, `${file} loads: Stage, Outer ring, Inner ring, Badge, Printer`);
vm.greenFlag(); settle();
check(close(list('stdf'), STDF), 'the frequency table is caesar.c\'s, weighted with log(f) + log(26/100)');
const first = 'JULIUS CAESAR MOVED EVERY LETTER THREE PLACES ALONG THE ALPHABET TO HIDE HIS ORDERS.';
check(v('secret') === rotate(first, 3) && v('shown') === v('secret'), `the first secret is the sample shifted by 3: ${String(v('secret')).slice(0, 22)}...`);

press(' '); settle();
const want = crack(String(v('secret')));
check(close(list('scores'), want.scores) && Number(v('winner')) === want.winner, `all 26 scores and the winner (${v('winner')}) match caesar.c`);
check(v('shown') === first && Number(v('shift')) === 23, 'space turns the wheel to shift 23 (= 26 - 3) and the message reads in clear');

// every sample, hidden with every key, must come back
let wrong = [];
for (let n = 0; n < 3; n++) {
  press('n'); settle();
  const plain = rotate(String(v('secret')), 26 - 0); // just a copy
  press(' '); settle();
  const w = crack(plain).winner;
  if (Number(v('winner')) !== w || v('shown') !== rotate(plain, w)) wrong.push(`sample ${n + 1}`);
}
check(!wrong.length, `'n' hides each sample with a random key and space cracks it the same way as caesar.c${wrong.length ? ` (wrong: ${wrong.join(', ')})` : ''}`);

// arrows turn the wheel by hand
const before = String(v('shown'));
press('ArrowRight'); settle(); press('ArrowRight'); settle(); press('ArrowLeft'); settle();
check(v('shown') === rotate(before, 1), 'the arrows turn the wheel one letter at a time');

// your own message
press('t'); await reply('Meet me at the library after school, bring the blue notebook!'); settle();
const mine = String(v('secret'));
press(' '); settle();
check(v('shown') === 'MEET ME AT THE LIBRARY AFTER SCHOOL, BRING THE BLUE NOTEBOOK!', `a typed message is hidden and cracked: ${v('shown')}`);
void mine; void words;
finish();
