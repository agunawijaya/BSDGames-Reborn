// Plays ppt.sb3 in the real Scratch VM: every character must be punched as its ASCII code (small and capital
// letters apart), the switches must build codes bit by bit, and p must punch what they show.
//   node tools/check-ppt.mjs ppt/ppt.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'ppt/ppt.sb3';
const { vm, rt, stage, v, list, reply, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const codes = (text) => [...text].map((c) => c.charCodeAt(0)).filter((n) => n >= 32 && n <= 126).slice(0, 24);
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
const click = (x, y) => {
  const at = { x: x + 240, y: 180 - y, canvasWidth: 480, canvasHeight: 360 };
  vm.postIOData('mouse', { ...at, isDown: true }); settle();
  vm.postIOData('mouse', { ...at, isDown: false }); settle();
};

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Head, Punch`);
vm.greenFlag(); settle();
check(same(list('codes'), codes('Hello, BSD!')), `"Hello, BSD!" is punched as ${list('codes').join(' ')}`);

let bad = [];
for (const m of ['abcXYZ', 'aA zZ 09', '~{|}^_`@', 'Tab\there é', 'The quick brown fox jumps over!']) {
  press('t'); await reply(m); settle();
  if (!same(list('codes'), codes(m))) bad.push(`${m} -> ${list('codes').join(' ')}`);
}
check(!bad.length, `typed text keeps small and capital letters apart, skips what has no code 32..126, stops at 24${bad.length ? ` (wrong: ${bad.join('; ')})` : ''}`);

// the switches: flip 64 and 1 to make 65, "A"
setVar('built', 0); setVar('code', 0);
const switchX = (weight) => -74 + [128, 64, 32, 16, 8, 4, 2, 1].indexOf(weight) * 38;
click(switchX(64), -62); click(switchX(1), -62);
check(Number(v('built')) === 65 && v('char') === 'A', `clicking the 64 and 1 switches builds ${v('built')} = "${v('char')}"`);
click(switchX(32), -62);
check(Number(v('built')) === 97 && v('char') === 'a', `adding 32 makes ${v('built')} = "${v('char')}": small letters are capitals + 32`);
click(switchX(32), -62);
check(Number(v('built')) === 65, 'clicking a switch again turns its bit off');
press('c'); settle(); press('p'); settle();
check(same(list('codes'), [65]), "'p' punches the built character onto a cleared tape");
finish();
