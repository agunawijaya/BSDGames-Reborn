// Plays whole games of fish.sb3 in the real Scratch VM, clicking ranks for the human, and checks every decision of
// the computer against fish.c's promove() rules, in order, from the hand it had at that moment.
//   node tools/check-fish.mjs fish/fish.sb3
import { loadSb3 } from './vm.mjs';
import { COL_X, COL_W, YOU_Y } from '../fish/make-sb3.mjs';

const file = process.argv[2] ?? 'fish/fish.sb3';
const { vm, rt, stage, v, list, words, step, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const click = (x, y) => { const at = { x: x + 240, y: 180 - y, canvasWidth: 480, canvasHeight: 360 }; vm.postIOData('mouse', { ...at, isDown: true }); settle(20000); vm.postIOData('mouse', { ...at, isDown: false }); settle(20000); };
// one trace line: 13 groups "comp userasked asked you," then "|rank|reason"
function verdict(line) {
  const [snap, rs, reason] = line.split('|'), r = Number(rs);
  const g = snap.split(',').filter(Boolean).map((x) => x.split('').map(Number));
  const held = (i) => g[i][0] > 0 && g[i][0] < 4;
  const first = (f) => { for (let i = 0; i < 13; i++) if (f(i)) return i + 1; return 0; };
  const rule1 = first((i) => g[i][1] === 1 && held(i));
  if (rule1) return reason === 'you asked for these before' && r === rule1;
  if (reason === 'I have the most of these') { let m = first(held) - 1; for (let i = m + 1; i < 13; i++) if (g[i][0] < 4 && g[i][0] > g[m][0]) m = i; return r === m + 1; }
  if (reason === 'I peeked...') return r === first((i) => g[i][3] > 0 && g[i][0] > 0);
  if (reason === 'I have not asked for these yet') { const f = first((i) => held(i) && g[i][2] === 0) || first(held); return r === f; }
  return false;
}

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Computer, Table`);
vm.greenFlag(); settle(); setVar('pause', 0);
let games = 0, decisions = 0, wrong = 0, cards = true, reasons = {}, memory = 0;
while (games < 12) {
  press('n'); settle(20000);
  for (let guard = 0; guard < 400 && Number(v('over')) === 0; guard++) {
    const you = list('you'), choices = you.map((n, i) => (n > 0 && n < 4 ? i : -1)).filter((i) => i >= 0);
    const r = choices[Math.floor(Math.random() * choices.length)];
    click(COL_X + r * COL_W, YOU_Y);
    const total = list('you').reduce((a, b) => a + b, 0) + list('comp').reduce((a, b) => a + b, 0) + list('deck').length;
    if (total !== 52) cards = false;
  }
  for (const line of words('trace')) { decisions++; if (!verdict(line)) wrong++; const why = line.split('|')[2]; reasons[why] = (reasons[why] || 0) + 1; if (why === 'you asked for these before') memory++; }
  games++;
}
check(cards, '12 whole games: the 52 cards are always all there, in the two hands or the deck');
check(wrong === 0 && decisions > 50, `${decisions} computer decisions all follow promove()'s rules in order (${Object.entries(reasons).map(([k, n]) => `${n} x "${k}"`).join(', ')})`);
check(memory > 0, `the computer really remembers: ${memory} times it asked back for a rank you had asked for`);
check(Number(v('over')) === 1 && Number(v('you books')) + Number(v('my books')) >= 1, `games end when a hand runs out (last game: you ${v('you books')} books, me ${v('my books')})`);
finish();
