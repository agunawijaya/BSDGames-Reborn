// Plays monop.sb3 in the real Scratch VM against a JavaScript copy of rent() (rent.c) and of the spread test in
// buy_h() (houses.c): for random houses, railroads, utilities and dice, every rent must match, and clicking a street
// must build exactly when the C would let you.
//   node tools/check-monop.mjs monop/monop.sb3
import { loadSb3 } from './vm.mjs';
import { RENT } from '../monop/make-sb3.mjs';

const file = process.argv[2] ?? 'monop/monop.sb3';
const { vm, rt, stage, v, list, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const N = (name) => Number(v(name));

function rent({ monop, houses, rr, util, roll }) {
  const street = RENT.map((r, k) => (monop ? (houses[k] === 0 ? r[0] * 2 : r[houses[k]]) : r[0]));
  return { street, rr: 25 << (rr - 1), util: util === 2 ? roll * 10 : roll * 4 };
}
const recompute = () => { rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'rent' }); settle(); };
const X0 = -186, XW = 86, CY = 70;
const click = (k) => { vm.postIOData('mouse', { x: 240 + X0 + (k - 1) * XW, y: 180 - CY, canvasWidth: 480, canvasHeight: 360 }); rt.startHats('event_whenstageclicked'); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Banker, Board`);
vm.greenFlag(); settle();
check(list('street rent').join() === '28,28,32' && N('rr rent') === 25 && N('util rent') === 28, 'whole group, no houses: 14 x 2, 14 x 2 and 16 x 2; one railroad 25; one utility, roll 7 x 4 = 28');

let bad = 0;
for (let t = 0; t < 300; t++) {
  const st = { monop: Math.round(Math.random()), houses: [0, 1, 2].map(() => Math.floor(Math.random() * 6)), rr: 1 + Math.floor(Math.random() * 4), util: 1 + Math.round(Math.random()) };
  const d1 = 1 + Math.floor(Math.random() * 6), d2 = 1 + Math.floor(Math.random() * 6);
  setVar('monop', st.monop); setList('houses', st.houses); setVar('rr', st.rr); setVar('util', st.util); setVar('die1', d1); setVar('die2', d2);
  recompute();
  const want = rent({ ...st, roll: d1 + d2 });
  if (list('street rent').join() !== want.street.join() || N('rr rent') !== want.rr || N('util rent') !== want.util) bad++;
}
check(bad === 0, '300 random boards: every street, railroad and utility rent matches rent()');
check((setVar('rr', 4), recompute(), N('rr rent')) === 200, 'four railroads: 25 << 3 = 200');

// building: even spread, at most a hotel, and only on a whole group
setVar('monop', 1); press('n'); settle();
let builds = 0, refused = 0, wrong = 0;
for (let t = 0; t < 200; t++) {
  const k = 1 + Math.floor(Math.random() * 3), before = list('houses');
  const temp = before.slice(); temp[k - 1]++;
  const ok = temp[k - 1] <= 5 && Math.abs(temp[0] - temp[1]) <= 1 && Math.abs(temp[0] - temp[2]) <= 1 && Math.abs(temp[1] - temp[2]) <= 1;
  click(k);
  if (list('houses').join() !== (ok ? temp : before).join()) wrong++;
  ok ? builds++ : refused++;
  if (list('houses').every((h) => h === 5)) { press('n'); settle(); }
}
check(wrong === 0 && builds > 20 && refused > 20, `200 clicks: ${builds} houses built and ${refused} refused, each exactly as buy_h() decides`);
press('m'); settle(); click(1);
check(list('houses').join() === '0,0,0' && /whole group/.test(v('message')), 'without the whole group, a click builds nothing');
finish();
