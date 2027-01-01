// Plays snake.sb3 in the real Scratch VM and checks chase(): the best direction and all eight weights must be
// snake.c's for the position before every move, and the loot must decide how often the best way is taken.
//   node tools/check-snake.mjs snake/snake.sb3
import { loadSb3 } from './vm.mjs';
import { MX, MY, ABSV, COLS, ROWS } from '../snake/make-sb3.mjs';

const file = process.argv[2] ?? 'snake/snake.sb3';
const { vm, rt, stage, v, list, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const N = (name) => Number(v(name));
function weights(st) { // chase(), up to the random pick (directions 1..8)
  const dc = st.yc - st.hc, dl = st.yl - st.hl, v1 = Math.sqrt(dc * dc + dl * dl);
  let best = 0, max = 0;
  for (let i = 0; i < 8; i++) { let vp = dc * MX[i] + dl * MY[i]; vp = v1 > 0 ? vp / (v1 * ABSV[i]) : 1; if (vp > max) { max = vp; best = i; } }
  const wt = [];
  for (let i = 0; i < 8; i++) {
    const c = st.hc + MX[i], l = st.hl + MY[i];
    let w = 0;
    if (c >= 0 && c < COLS && l >= 0 && l < ROWS && !(c === st.mc && l === st.ml)) { w = i === best ? Math.floor(st.loot / 10) : 1; if (i + 1 === st.oldw) w += Math.floor(st.loot / 20); }
    wt.push(w);
  }
  return { best: best + 1, wt };
}
const state = () => ({ yc: N('yc'), yl: N('yl'), hc: N('hc'), hl: N('hl'), mc: N('mc'), ml: N('ml'), loot: N('loot'), oldw: N('oldw') });
// let the snake hunt a player who stays put; count how often it takes the best way
function hunt(loot, moves) {
  let taken = 0, done = 0, bad = 0;
  press('n'); settle(); setVar('loot', loot);
  while (done < moves) {
    if (N('caught') === 1) { press('n'); settle(); setVar('loot', loot); }
    const before = state(), want = weights(before);
    press(' '); settle();
    if (N('best') !== want.best || list('wt').join() !== want.wt.join() || !(want.wt[N('oldw') - 1] > 0)) bad++;
    if (N('oldw') === want.best) taken++;
    done++;
  }
  return { taken, bad };
}

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Snake, Board`);
vm.greenFlag(); settle();
const poor = hunt(0, 200), mid = hunt(100, 200), rich = hunt(400, 200);
check(poor.bad + mid.bad + rich.bad === 0, '600 moves: the best direction and all eight weights match chase() every time, and the snake only goes where the weight is above 0');
check(poor.taken === 0, `with loot 0 the best way has weight 0 / 10 = 0: taken ${poor.taken} times in 200 moves`);
check(mid.taken > 60 && rich.taken > mid.taken, `richer means keener: best way taken ${mid.taken} of 200 times with loot 100, ${rich.taken} with loot 400`);

press('n'); settle(); setVar('loot', 0);
const before = N('loot'), coin = [N('mc'), N('ml')];
setVar('yc', coin[0] - 1 < 0 ? coin[0] + 1 : coin[0] - 1); setVar('yl', coin[1]);
press(coin[0] - 1 < 0 ? 'ArrowLeft' : 'ArrowRight'); settle();
check(N('loot') === before + 25 && (N('mc') !== coin[0] || N('ml') !== coin[1]), 'stepping onto the money adds 25 loot and puts new money down');
finish();
