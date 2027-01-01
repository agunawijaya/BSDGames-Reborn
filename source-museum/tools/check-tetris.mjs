// Plays tetris.sb3 in the real Scratch VM with random keys (gravity off) and after every key compares the whole board
// with the same rules in JavaScript: fits_in() with built-in walls, rotation by the shapes table, place() and elide().
//   node tools/check-tetris.mjs tetris/tetris.sb3
import { loadSb3 } from './vm.mjs';
import { B_COLS, B_SIZE, START, SHAPES } from '../tetris/make-sb3.mjs';

const file = process.argv[2] ?? 'tetris/tetris.sb3';
const { vm, rt, stage, v, list, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const RINGS = [[0, 7], [1, 8], [2, 9, 10, 11], [3], [4, 12, 13, 14], [5, 15, 16, 17], [6, 18]];
const COLOR = []; RINGS.forEach((r, k) => r.forEach((sh) => { COLOR[sh] = k + 2; }));
let board, shape, pos, rows;
const fits = (sh, at) => [0, ...SHAPES[sh][1]].every((o) => board[at + o] === 0);
function elide() { // tetris.c
  for (let i = 1; i < 21; i++) {
    let base = i * B_COLS + 1;
    if (board.slice(base, base + B_COLS - 2).every((c) => c !== 0)) {
      rows++;
      for (let j = 0; j < B_COLS - 2; j++) board[base + j] = 0;
      while (--base !== 0) board[base + B_COLS] = board[base];
    }
  }
}
function land() { for (const o of [0, ...SHAPES[shape][1]]) board[pos + o] = COLOR[shape]; elide(); }
const sync = () => { shape = Number(v('shape')); pos = Number(v('pos')); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Game, Screen`);
vm.greenFlag(); step(1); setVar('gravity', 0); settle();
// setup_board(): walls where i <= 2 * B_COLS or i % B_COLS < 2, counting i down from B_SIZE
board = Array.from({ length: B_SIZE }, (_, k) => ((B_SIZE - k) <= 2 * B_COLS || (B_SIZE - k) % B_COLS < 2 ? 1 : 0));
check(list('board').join() === board.join() && Number(v('pos')) === START, 'setup_board(): side walls and a two-row floor, the first piece at square 17');
sync(); rows = 0;
let wrong = 0, landings = 0, turns = 0, games = 1;
const keys = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'ArrowDown', ' '];
for (let n = 0; n < 700; n++) {
  if (Number(v('over')) === 1) { press('n'); settle(); board = list('board'); sync(); rows = 0; games++; continue; }
  const key = keys[Math.floor(Math.random() * keys.length)];
  if (key === 'ArrowLeft' && fits(shape, pos - 1)) pos--;
  if (key === 'ArrowRight' && fits(shape, pos + 1)) pos++;
  if (key === 'ArrowUp' && fits(SHAPES[shape][0], pos)) { shape = SHAPES[shape][0]; turns++; }
  let landed = false;
  if (key === 'ArrowDown') { if (fits(shape, pos + B_COLS)) pos += B_COLS; else { land(); landed = true; } }
  if (key === ' ') { while (fits(shape, pos + B_COLS)) pos += B_COLS; land(); landed = true; }
  press(key); settle();
  if (landed) { landings++; sync(); }
  if (list('board').join() !== board.join() || Number(v('pos')) !== pos || Number(v('shape')) !== shape || Number(v('rows')) !== rows) { wrong++; board = list('board'); sync(); rows = Number(v('rows')); }
}
check(wrong === 0, `700 random keys over ${games} game(s): board, position, shape and rows match after every key (${landings} pieces landed, ${turns} turns)`);
// elide(): fill the bottom row except where a flat I piece (shape 6) will land, put a few blocks above, drop
press('n'); settle(); board = list('board'); rows = 0;
const listBoard = stage.lookupVariableByNameAndType('board', 'list');
for (let c = 1; c <= 10; c++) if (c < 4 || c > 7) board[20 * B_COLS + c] = 3;
board[19 * B_COLS + 2] = 5; board[19 * B_COLS + 9] = 5; board[18 * B_COLS + 9] = 4;
listBoard.value = board.slice(); listBoard._monitorUpToDate = false;
setVar('shape', 6); setVar('pos', START); shape = 6; pos = START;
while (fits(shape, pos + B_COLS)) pos += B_COLS;
land();
press(' '); settle();
check(Number(v('rows')) === 1 && list('board').join() === board.join() && board[20 * B_COLS + 2] === 5 && board[20 * B_COLS + 9] === 5 && board[19 * B_COLS + 9] === 4,
  'elide(): a full bottom row disappears and the blocks above it move down one row');
check(SHAPES.every(([rot], k) => { let s = k, steps = 0; do { s = SHAPES[s][0]; steps++; } while (s !== k && steps < 5); return s === k && [1, 2, 4].includes(steps); }), 'the rot numbers make rings of 1, 2 or 4 shapes: turning four times (or fewer) always comes back');
finish();
