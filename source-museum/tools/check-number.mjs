// Plays number.sb3 in the real Scratch VM and checks every reading against a JavaScript copy of
// number.c's unit() and number(): groups of three from the right, each read the same way, then named.
//   node tools/check-number.mjs number/number.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'number/number.sb3';
const { vm, rt, v, words: list, reply, settle, press, check, finish } = await loadSb3(file);
const ONES = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve',
  'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', 'ten', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
const BIG = ['', 'thousand', 'million', 'billion'];
function group(g) { // number(): one group of up to three digits
  const val = Number(g), h = Math.floor(val / 100), t = val % 100, out = [];
  if (h) out.push(`${ONES[h]} hundred`);
  if (t) out.push(t < 20 ? ONES[t] : TENS[Math.floor(t / 10)] + (t % 10 ? `-${ONES[t % 10]}` : ''));
  return out.join(' ');
}
function read(digits) { // unit(): the leftover digits first, then threes
  const s = digits.replace(/^0+(?=.)/, '');
  const groups = [];
  for (let end = s.length; end > 0; end -= 3) groups.unshift(s.slice(Math.max(0, end - 3), end));
  const lines = groups.map((g, k) => { const w = group(g); return w && (groups.length - 1 - k ? `${w} ${BIG[groups.length - 1 - k]}` : w); }).filter(Boolean);
  return lines.length ? lines : ['zero'];
}
const type = async (text) => { press(' '); await reply(text); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Reader, Board`);
vm.greenFlag(); settle();
check(v('words') === 'one thousand nine hundred eighty-four', `the green flag reads 1984 as "${v('words')}"`);

const cases = ['0', '7', '10', '13', '20', '21', '99', '100', '101', '110', '115', '999', '1000', '1001', '1010', '2019',
  '100000', '1000000', '1000001', '12345678', '20000016', '700000000000', '999999999999', '007', '000', ' 42 '];
let bad = [];
for (const c of cases) {
  await type(c);
  const want = read(c.trim());
  if (v('words') !== want.join(' ') || list('lines').join('|') !== want.map((l) => `${l}.`).join('|').replace('zero.', 'zero.')) bad.push(`${c} -> "${v('words')}"`);
}
check(!bad.length, `${cases.length} tricky numbers read exactly like number.c (teens, hundreds, empty groups, leading zeros)${bad.length ? `: wrong ${bad.slice(0, 3).join('; ')}` : ''}`);

await type('12a4');
check(v('words') === '', 'letters are refused with a message');
await type('1234567890123');
check(v('words') === '', '13 digits are refused (the project reads up to 999 billion)');

let randomBad = 0;
for (let k = 0; k < 25; k++) { press('r'); settle(); if (v('words') !== read(String(v('number'))).join(' ')) randomBad++; }
check(randomBad === 0, `'r': 25 random numbers of 1 to 12 digits read correctly`);
await type('1984');
check(list('lines').join(' / ') === 'one thousand. / nine hundred eighty-four.', `like the original, each group is also a line of its own: ${list('lines').join(' / ')}`);
finish();
