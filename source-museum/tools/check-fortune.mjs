// Plays fortune.sb3 in the real Scratch VM: strfile's index must hold the byte where each fortune starts (and
// the end), every pick must read exactly that fortune by jumping to its offset, and picks must be fair.
//   node tools/check-fortune.mjs fortune/fortune.sb3
import { loadSb3 } from './vm.mjs';
import { FORTUNES, FILE } from '../fortune/make-sb3.mjs';

const file = process.argv[2] ?? 'fortune/fortune.sb3';
const { vm, rt, stage, v, list, step, settle, press, check, finish } = await loadSb3(file);
// strfile pauses so you can watch it: run in real time until it is done
const waitIdle = (ms) => { const end = Date.now() + ms; step(3); while (Date.now() < end && Number(v('busy')) !== 0) step(); };
// strfile: offset 0, then the byte after every "%¶" line (the last one is the end of the file)
const want = [0]; let at = 0;
for (const f of FORTUNES) { at += f.length + 1 + 2; want.push(at); }
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Librarian, Board`);
vm.greenFlag(); waitIdle(8000);
check(v('file') === FILE && same(list('offsets'), want), `strfile's index: ${list('offsets').join(', ')}`);

let wrong = 0;
for (let k = 0; k < 40; k++) { press(' '); settle(); if (v('fortune') !== FORTUNES[Number(v('pick'))]) wrong++; }
check(!wrong, 'each of 40 fortunes is read by jumping to its offset and stopping at the next "¶%¶"');

press('s'); waitIdle(8000);
check(Number(v('picks')) === 0 && same(list('counts'), Array(10).fill(0)), "'s' runs strfile again and clears the counts");
press('m'); settle(60000); press('m'); settle(60000);
const counts = list('counts'), n = Number(v('picks'));
const worst = Math.max(...counts.map((c) => Math.abs(c / n - 0.1)));
check(n === 2000 && worst < 0.035, `2000 fortunes: every saying comes up about 10% of the time (worst gap ${(worst * 100).toFixed(1)} points)`);
void stage;
finish();
