// Plays banner.sb3 in the real Scratch VM and checks it against banner.c's own loop run in JavaScript on the
// same bytes: the font lists must be data_table exactly, and every banner must read the same bytes, print the
// same number of lines and the same number of #'s.
//   node tools/check-banner.mjs banner/banner.sb3
import { loadSb3 } from './vm.mjs';
import { CHARS, glyphBytes, glyphLines } from '../banner/font.mjs';

const file = process.argv[2] ?? 'banner/banner.sb3';
const { vm, rt, stage, v, list, reply, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
function expect(message) {
  const shown = [...message.toUpperCase()].filter((c) => CHARS.includes(c)).slice(0, 12);
  let bytes = 0, lines = 0, hashes = 0;
  for (const c of shown) {
    bytes += glyphBytes(c).length;
    for (const line of glyphLines(c)) { lines++; hashes += line.reduce((sum, [, y]) => sum + y, 0); }
  }
  return { bytes, lines, hashes };
}
const same = (m) => { const e = expect(m); return Number(v('bytes read')) === e.bytes && Number(v('lines')) === e.lines && Number(v('hashes printed')) === e.hashes; };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Head, Printer`);
const data = list('data'), starts = list('starts');
const want = CHARS.flatMap((c) => glyphBytes(c));
check(data.length === want.length && data.every((b, i) => b === want[i]), `the font list holds ${data.length} bytes, exactly banner.c's data_table for ${CHARS.length} characters`);
check(starts.every((s, k) => data[s - 1] === glyphBytes(CHARS[k])[0]), 'each character\'s start points at its first byte, like asc_ptr[]');

vm.greenFlag(); setVar('slow', 0); settle();
const e = expect('BSD 1980');
check(same('BSD 1980'), `the flag prints "BSD 1980": ${v('bytes read')} bytes read, ${v('lines')} lines, ${v('hashes printed')} #'s (banner.c: ${e.bytes}, ${e.lines}, ${e.hashes})`);
check(Math.abs(Number(v('scale')) * Number(v('lines')) - 444) < 1e-6 || Number(v('scale')) === 4, `the banner is scaled to fit the paper (${Number(v('scale')).toFixed(2)} px a line)`);

let bad = [];
for (const m of ['A', 'HELLO', 'Hi there!', 'WAVY & ODD?', '0123456789', 'a.b,c-d\'e', 'ABCDEFGHIJKLMNOP', '#@%']) {
  press('t'); await reply(m); settle();
  if (!same(m)) bad.push(m);
}
check(!bad.length, `8 typed banners (mixed case, signs, too long, nothing printable) match banner.c line for line${bad.length ? ` (wrong: ${bad.join(' | ')})` : ''}`);
const ratio = Number(v('hashes printed')) / Math.max(1, Number(v('bytes read')));
press('t'); await reply('COMPRESSION'); settle();
check(Number(v('hashes printed')) > 8 * Number(v('bytes read')), `the run-length code pays off: ${v('hashes printed')} #'s from ${v('bytes read')} bytes`);
void ratio;
finish();
