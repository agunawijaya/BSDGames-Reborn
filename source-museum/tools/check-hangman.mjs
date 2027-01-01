// Plays hangman.sb3 in the real Scratch VM and checks getword()'s unfairness: a word's chance must follow the
// length of the word before it, the first word must never come up, and short or capitalised words never.
//   node tools/check-hangman.mjs hangman/hangman.sb3
import { loadSb3 } from './vm.mjs';
import { DICT } from '../hangman/make-sb3.mjs';

const file = process.argv[2] ?? 'hangman/hangman.sb3';
const { vm, rt, v, list, settle, press, check, finish } = await loadSb3(file);
// the exact chance of each word: (length of the previous line + its newline) among the valid candidates
const valid = DICT.map((w, i) => i > 0 && w.length >= 6 && w === w.toLowerCase());
const weight = DICT.map((_, i) => (valid[i] ? DICT[i - 1].length + 1 : 0));
const total = weight.reduce((a, b) => a + b, 0);
const chance = weight.map((w) => w / total);

check(rt.targets.filter((t) => t.isOriginal).length === 4, `${file} loads: Stage, Dart, Picker, Board`);
vm.greenFlag(); settle();
check(Number(v('size')) === DICT.reduce((n, w) => n + w.length + 1, 0), `the file is ${v('size')} bytes: every word plus its newline`);

press(' '); settle(20000);
check(Number(v('picks')) === 1 && valid[Number(v('pick')) - 1], `space picks one word (${v('word')}, after ${v('tries')} throw(s))`);
press('r'); settle();
press('m'); settle(50000); press('m'); settle(50000);
const counts = list('counts'), n = Number(v('picks'));
check(n === 2000, `m, m: ${n} picks`);
check(counts[0] === 0, `the first word, "${DICT[0]}", is never picked (${counts[0]} times)`);
check(DICT.every((w, i) => valid[i] || counts[i] === 0), 'short words and "Paris" are always thrown back');
const worst = Math.max(...counts.map((c, i) => Math.abs(c / n - chance[i])));
const top = counts.indexOf(Math.max(...counts));
check(worst < 0.04, `every word comes up as often as the length of the word before it predicts (worst gap ${(worst * 100).toFixed(1)} points)`);
check(DICT[top] === 'kangaroo', `"kangaroo", after "extraordinarily", wins by far: ${(counts[top] / n * 100).toFixed(0)}% (exactly ${(chance[top] * 100).toFixed(0)}% expected, a fair pick would give ${(100 / valid.filter(Boolean).length).toFixed(0)}%)`);
finish();
