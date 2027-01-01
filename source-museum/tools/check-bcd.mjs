// Plays bcd.sb3 in the real Scratch VM: every column must get bcd.c's holes[] pattern for the upper-cased
// character, and the explanation must name the right rows (a zone plus a digit for letters).
//   node tools/check-bcd.mjs bcd/bcd.sb3
import { readFileSync } from 'node:fs';
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'bcd/bcd.sb3';
const { vm, rt, stage, v, list, reply, settle, press, check, finish } = await loadSb3(file);
const src = readFileSync(new URL('../../BSDGames-master/bcd/bcd.c', import.meta.url), 'utf8');
const HOLES = src.slice(src.indexOf('holes[256]')).split('{')[1].split('};')[0].split(/[,\s]+/).filter(Boolean).map((h) => parseInt(h, 16));
const ROWS = ['12', '11', '0', '1', '2', '3', '4', '5', '6', '7', '8', '9'];
const card = (text) => [...text.slice(0, 48).toUpperCase()].map((c) => HOLES[c.charCodeAt(0)] ?? 0);
const rowsOf = (pattern) => ROWS.filter((_, r) => (pattern >> (11 - r)) & 1).join(' + ') || 'NO HOLES';
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 2, `${file} loads: Stage, Puncher`);
check(same(list('holes'), Array.from({ length: 64 }, (_, k) => HOLES[32 + k])), "the holes list is bcd.c's holes[] for codes 32..95");
vm.greenFlag(); settle();
const first = 'HELLO FROM 1989: ZONE + DIGIT = LETTER';
check(same(list('cols'), card(first)), `the first card has bcd.c's pattern in each of its ${list('cols').length} columns`);

let bad = [];
for (const m of ['abc xyz', 'QR', 'The quick brown fox jumps over the lazy dog 0123', '$%&*()-+=/,.;:\'"!?<>#@', 'x'.repeat(60)]) {
  press('t'); await reply(m); settle();
  if (!same(list('cols'), card(m))) bad.push(m.slice(0, 16));
}
check(!bad.length, `typed cards are upper-cased, cut at 48 columns and punched from the table${bad.length ? ` (wrong: ${bad.join(' | ')})` : ''}`);

press('t'); await reply('AJSR05&'); settle();
const want = [...'AJSR05&'].map((c) => rowsOf(HOLES[c.charCodeAt(0)]));
const got = [];
for (let k = 1; k <= 7; k++) {
  const at = { x: -212 + (k - 1) * 9 + 240, y: 180 - 70, canvasWidth: 480, canvasHeight: 360 };
  vm.postIOData('mouse', { ...at, isDown: true }); settle(); vm.postIOData('mouse', { ...at, isDown: false }); settle();
  got.push(v('rows'));
}
check(same(got, want), `clicking each column explains it: ${got.join(' | ')}`);
check(Number(v('selected')) === 7 && v('hex') === HOLES['&'.charCodeAt(0)].toString(16).toUpperCase().padStart(3, '0'), `the table value is shown in hex like bcd.c writes it (& = ${v('hex')})`);
finish();
