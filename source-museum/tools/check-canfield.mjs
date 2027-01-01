// Plays canfield.sb3 in the real Scratch VM against JavaScript copies of rankhigher(), samesuit(), ranklower() and
// diffcolor() from canfield.c: for random deals and every card you could hold, each foundation and tableau verdict
// must match, including the moves round the corner (an Ace on a King, a King under an Ace).
//   node tools/check-canfield.mjs canfield/canfield.sb3
import { loadSb3 } from './vm.mjs';

const file = process.argv[2] ?? 'canfield/canfield.sb3';
const { vm, rt, stage, v, list, words, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const N = (name) => Number(v(name));
const truthy = (name) => words(name).map((w) => w.toLowerCase() === 'true');

const Ace = 1, King = 13;
const rankhigher = (card, top) => (top === King ? card === Ace : card - 1 === top);
const ranklower = (card, top) => (top === Ace ? card === King : card + 1 === top);
const isRed = (suit) => suit === 2 || suit === 3;
function judge({ base, found, tabRank, tabSuit, rank, suit }) {
  const foundOk = found.map((top, k) => (top === 0 ? rank === base && suit === k + 1 : rankhigher(rank, top) && suit === k + 1));
  const tabOk = tabRank.map((top, k) => ranklower(rank, top) && isRed(suit) !== isRed(tabSuit[k]));
  return { foundOk, tabOk };
}
const rerun = () => { rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'judge' }); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Judge, Table`);
vm.greenFlag(); settle();
check(truthy('found ok')[1] && truthy('tab ok')[0] && N('wrap') === 1, 'it starts with the Ace of hearts: it may go on the King of hearts (round the corner) and under the 2 of spades');

let cases = 0, bad = 0, corners = 0;
for (let t = 0; t < 60; t++) {
  const st = {
    base: 1 + Math.floor(Math.random() * 13),
    found: [0, 1, 2, 3].map(() => (Math.random() < 0.2 ? 0 : 1 + Math.floor(Math.random() * 13))),
    tabRank: [0, 1, 2, 3].map(() => 1 + Math.floor(Math.random() * 13)),
    tabSuit: [0, 1, 2, 3].map(() => 1 + Math.floor(Math.random() * 4)),
  };
  setVar('base', st.base); setList('found', st.found); setList('tab rank', st.tabRank); setList('tab suit', st.tabSuit);
  for (let rank = 1; rank <= 13; rank++) for (let suit = 1; suit <= 4; suit++) {
    setVar('rank', rank); setVar('suit', suit); rerun();
    const want = judge({ ...st, rank, suit });
    cases++;
    if (truthy('found ok').join() !== want.foundOk.join() || truthy('tab ok').join() !== want.tabOk.join()) bad++;
    if ((rank === Ace && want.foundOk.some((ok, k) => ok && st.found[k] === King)) || (rank === King && want.tabOk.some((ok, k) => ok && st.tabRank[k] === Ace))) corners++;
  }
}
check(bad === 0, `${cases} cards on 60 random deals: every foundation and tableau verdict matches canfield.c`);
check(corners > 5, `${corners} of them were moves round the corner, Ace on King or King under Ace`);

press('n'); settle();
const r0 = N('rank'); press('ArrowLeft'); settle();
check(N('rank') === (r0 === 1 ? 13 : r0 - 1), 'the left arrow steps your card down a rank, from the Ace round to the King');
finish();
