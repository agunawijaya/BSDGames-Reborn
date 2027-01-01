// Plays boggle.sb3 in the real Scratch VM and checks its hand-made stack against the same backtracking search
// in JavaScript: same path, same squares tried, same steps back, for words that are and are not on the board.
//   node tools/check-boggle.mjs boggle/boggle.sb3
import { loadSb3 } from './vm.mjs';
import { START_BOARD, START_WORD, CUBES } from '../boggle/make-sb3.mjs';

const file = process.argv[2] ?? 'boggle/boggle.sb3';
const { vm, rt, stage, v, list, words, reply, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const adj = (a, b) => a !== b && Math.abs((a >> 2) - (b >> 2)) <= 1 && Math.abs((a & 3) - (b & 3)) <= 1;
function search(board, word) { // checkword() as a loop, squares 0..15, reported as 1..16
  word = word.toLowerCase();
  const letters = [];
  for (let i = 0; i < word.length; i++) { letters.push(word[i]); if (word[i] === 'q') { if (word[i + 1] !== 'u') letters.push('!'); else i++; } }
  const path = [], from = [0]; let depth = 0, tries = 0, backs = 0;
  if (!letters.length) return { path: [], tries, backs, found: false };
  while (depth >= 0) {
    let s = from[depth], ok = -1;
    for (; s < 16; s++) { tries++; if (board[s] === letters[depth] && !path.slice(0, depth).includes(s) && (depth === 0 || adj(path[depth - 1], s))) { ok = s; s++; break; } }
    if (ok < 0) { backs++; depth--; path.length = Math.max(depth, 0); continue; }
    path[depth] = ok; from[depth] = ok + 1;
    if (depth === letters.length - 1) return { path: path.map((x) => x + 1), tries, backs, found: true };
    depth++; from[depth] = 0;
  }
  return { path: [], tries, backs, found: false };
}
const agrees = (board, word) => {
  const w = search(board, word);
  return Number(v('found')) === (w.found ? 1 : 0) && Number(v('tries')) === w.tries && Number(v('backs')) === w.backs && list('path').join() === w.path.join();
};
const find = async (word) => { press('t'); await reply(word); settle(50000); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Finder, Board`);
vm.greenFlag(); step(1); setVar('slow', 0);
{ const end = Date.now() + 10000; while (Date.now() < end && Number(v('busy')) !== 0) step(); }
const start = search(START_BOARD, START_WORD);
check(agrees(START_BOARD, START_WORD) && start.backs > 0, `"${START_WORD}" is found along ${list('path').join('-')} after ${v('backs')} steps back and ${v('tries')} squares tried`);

let bad = [], n = 0, foundSome = 0, missed = 0;
for (let round = 0; round < 12; round++) {
  press('r'); settle();
  const board = words('board').join('');
  if (board.length !== 16 || ![...board].every((c, i) => CUBES.some((cube) => cube.includes(c)))) bad.push(`board ${board}`);
  // a word traced on the board by a random walk, one scrambled, and one with a q
  let sq = Math.floor(Math.random() * 16), walk = board[sq]; const seen = [sq];
  for (let k = 0; k < 4; k++) { const next = [...Array(16).keys()].filter((t) => adj(sq, t) && !seen.includes(t)); if (!next.length) break; sq = next[Math.floor(Math.random() * next.length)]; seen.push(sq); walk += board[sq]; }
  for (const w of [walk.replace(/q/g, 'qu'), [...walk].reverse().join('').replace(/q/g, 'qu').split('').sort().join(''), 'quiet', 'qi']) {
    await find(w); n++;
    if (!agrees(board, w)) bad.push(`${board} ${w}: ${list('path').join('-')} ${v('tries')}/${v('backs')}`);
    if (Number(v('found')) === 1) foundSome++; else missed++;
  }
}
check(!bad.length, `${n} searches on 12 rolled boards match the backtracking search exactly${bad.length ? `: ${bad.slice(0, 2).join('; ')}` : ''}`);
check(foundSome >= 12 && missed > 0, `words traced on the board are always found (${foundSome} found, ${missed} not), and "qi" never (no u after the q)`);
finish();
