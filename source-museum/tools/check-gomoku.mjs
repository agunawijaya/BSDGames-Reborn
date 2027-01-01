// Plays gomoku.sb3 against itself in the real Scratch VM and checks every move against the same frame analysis in
// JavaScript: the frame values of every square, the best square for each colour, and the block-only-if-needed rule.
//   node tools/check-gomoku.mjs gomoku/gomoku.sb3
import { loadSb3 } from './vm.mjs';
import { N } from '../gomoku/make-sb3.mjs';

const file = process.argv[2] ?? 'gomoku/gomoku.sb3';
const { vm, rt, v, list, settle, press, check, finish } = await loadSb3(file);
const DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
function frames(board) { // need[me][sq], count[me][sq], sq 0..168
  const need = { 1: [], 2: [] }, count = { 1: [], 2: [] };
  for (let sq = 0; sq < N * N; sq++) for (const me of [1, 2]) {
    let best = 9, n = 0;
    if (board[sq] === 0) {
      best = 5;
      const col = sq % N, row = Math.floor(sq / N);
      for (const [dc, dr] of DIRS) for (let o = 0; o < 5; o++) {
        let own = 0, dead = false;
        for (let k = 0; k < 5; k++) {
          const c = col + (k - o) * dc, r = row + (k - o) * dr;
          if (c < 0 || c >= N || r < 0 || r >= N) { dead = true; continue; }
          const x = board[r * N + c];
          if (x === me) own++; else if (x === 3 - me) dead = true;
        }
        if (!dead) { n++; best = Math.min(best, 4 - own); }
      }
    }
    need[me].push(best); count[me].push(n);
  }
  return { need, count };
}
const dist = (sq) => Math.abs((sq % N) - 6) + Math.abs(Math.floor(sq / N) - 6);
function pick(board, turn) {
  const { need, count } = frames(board);
  const better = (me, a, b) => need[me][a] < need[me][b] || (need[me][a] === need[me][b] && (count[me][a] > count[me][b] || (count[me][a] === count[me][b] && dist(a) < dist(b))));
  let b1 = -1, b2 = -1;
  for (let a = 0; a < N * N; a++) if (board[a] === 0) { if (b1 < 0 || better(1, a, b1)) b1 = a; if (b2 < 0 || better(2, a, b2)) b2 = a; }
  const [me, them] = turn === 1 ? [b1, b2] : [b2, b1];
  const own = need[turn][me], theirs = need[3 - turn][them];
  return theirs <= 1 && (own > 1 || theirs < own) ? them + 1 : me + 1;
}
const five = (board, sq, who) => { const col = sq % N, row = Math.floor(sq / N); return DIRS.some(([dc, dr]) => { let n = 1; for (const s of [1, -1]) for (let k = 1; ; k++) { const c = col + s * k * dc, r = row + s * k * dr; if (c < 0 || c >= N || r < 0 || r >= N || board[r * N + c] !== who) break; n++; } return n >= 5; }); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Player, Board`);
vm.greenFlag(); settle();
let moves = 0, wrongPick = 0, wrongFrames = 0, games = 0, endings = {};
for (let gm = 0; gm < 4; gm++) {
  press('n'); settle();
  // a different opening each game: the first black stone is placed by clicking
  const first = [84, 70, 98, 60][gm];
  const at = { x: -228 + 12 + (first % N) * 24 + 240, y: 180 - (156 - 12 - Math.floor(first / N) * 24), canvasWidth: 480, canvasHeight: 360 };
  vm.postIOData('mouse', { ...at, isDown: true }); settle(); vm.postIOData('mouse', { ...at, isDown: false }); settle();
  for (let guard = 0; guard < 200 && Number(v('winner')) === 0; guard++) {
    const board = list('board'), turn = Number(v('turn'));
    const f = frames(board);
    if (list('need 1').join() !== f.need[1].join() || list('need 2').join() !== f.need[2].join()) wrongFrames++;
    const want = pick(board, turn);
    press('s'); settle();
    moves++;
    if (Number(v('last')) !== want) wrongPick++;
    const after = list('board');
    if (five(after, Number(v('last')) - 1, turn) !== (Number(v('winner')) === turn)) wrongPick++;
  }
  endings[Number(v('winner'))] = (endings[Number(v('winner'))] || 0) + 1;
  games++;
}
check(wrongFrames === 0, `before each of ${moves} moves, every square's frame value matches for both colours`);
check(wrongPick === 0, `all ${moves} computer moves match better() + "block only if we have to", and wins are spotted exactly (${JSON.stringify(endings)})`);
finish();
