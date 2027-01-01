// Plays morse.sb3 in the real Scratch VM: the tables must be morse.c's, sending must spell the right codes,
// and keyed signals must decode by searching the table in decode()'s order ('x' when nothing matches).
//   node tools/check-morse.mjs morse/morse.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'morse/morse.sb3';
const { vm, rt, stage, v, words, reply, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const ALPH = ['.-', '-...', '-.-.', '-..', '.', '..-.', '--.', '....', '..', '.---', '-.-', '.-..', '--', '-.', '---', '.--.',
  '--.-', '.-.', '...', '-', '..-', '...-', '.--', '-..-', '-.--', '--..'];
const DIGITS = ['-----', '.----', '..---', '...--', '....-', '.....', '-....', '--...', '---..', '----.'];
const LETTERS = [...'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const CODE = Object.fromEntries(LETTERS.map((l, k) => [l, [...DIGITS, ...ALPH][k]]));
// run the project in real time (its waits and its "quiet for a moment" rule use the clock)
const runFor = (ms) => { const end = Date.now() + ms; while (Date.now() < end) step(); };
const key = (name, down) => vm.postIOData('keyboard', { key: name, isDown: down });

check(rt.targets.filter((t) => t.isOriginal).length === 4, `${file} loads: Stage, Key, Lamp, Tape`);
vm.greenFlag(); settle();
check(words('codes').join(' ') === [...DIGITS, ...ALPH].join(' ') && words('letters').join('') === LETTERS.join(''),
  'the two tables are morse.c\'s digit[] and alph[], digits first as decode() searches them');

// sending: each letter is looked up and its code is sent
setVar('unit', 0.004);
press('t'); await reply('SOS 73 Hi'); runFor(1500); settle();
const wantSignal = 'SOS 73 HI'.split('').map((c) => (c === ' ' ? '/' : CODE[c])).join(' ');
check(v('tape') === 'SOS 73 HI' && String(v('signal')).trim() === wantSignal,
  `typing "SOS 73 Hi" sends ${String(v('signal')).trim()} and prints SOS 73 HI`);

// keying with the arrows: dit = left, daw = right; a pause ends the letter
press('c'); settle();
const keyIn = (code) => { for (const sym of code) { press(sym === '.' ? 'ArrowLeft' : 'ArrowRight'); runFor(60); settle(); } runFor(1100); settle(); };
let searchOk = true, got = '';
for (const l of ['E', 'S', '0', 'Z', '7']) {
  keyIn(CODE[l]); got += String(v('tape')).slice(-1);
  if (Number(v('comparisons')) !== LETTERS.indexOf(l) + 1) searchOk = false;
}
check(got === 'ES0Z7', `keyed codes decode to ${got}`);
check(searchOk, 'each decode compares entry by entry until it matches (0 takes 1 comparison, E 15, Z 36)');
keyIn('......');
check(String(v('tape')).endsWith('x') && Number(v('comparisons')) === 36, 'a code that is in no table becomes x ("line noise") after all 36 comparisons');

// the real key: hold space briefly for a dit, longer for a daw
press('c'); settle();
const hold = (ms) => { key(' ', true); runFor(ms); key(' ', false); runFor(80); settle(); };
hold(70); hold(420); runFor(1100); settle();
check(v('tape') === 'A', `holding space 0.07 s then 0.42 s keys .- and decodes to ${v('tape') || '(nothing)'}`);
finish();
