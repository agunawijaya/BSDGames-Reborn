// Plays mille.sb3 in the real Scratch VM against a JavaScript copy of the repair-card part of calcmove() (comp.c),
// for a computer that cannot play: every card's value and the card it throws away must match, over random hands
// and random counts of cards gone by. Then space must discard that card and count it as seen.
//   node tools/check-mille.mjs mille/mille.sb3
import { loadSb3 } from './vm.mjs';
import { HAND, HAZARDS } from '../mille/make-sb3.mjs';

const file = process.argv[2] ?? 'mille/mille.sb3';
const { vm, rt, stage, v, list, settle, press, check, finish } = await loadSb3(file);
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const N = (name) => Number(v(name));

// calcmove() with cango == 0: card = hand[i] (1 Gasoline, 2 Spare Tire, 3 Repairs), oppos = its hazard
function calcmove(hand, seenHazard, seenRepair) {
  const count = [0, 0, 0, 0];
  for (const t of hand) count[t]++;
  let curmin = 101, nummin = -1;
  const value = hand.map((t, i) => {
    let val;
    if (seenHazard[t] === HAZARDS || seenHazard[t] + count[t] > HAZARDS) val = 0;
    else val = Math.trunc((HAZARDS * 6 + seenRepair[t] - seenHazard[t]) / (count[t] * count[t]));
    count[t]--;
    if (val <= curmin) { nummin = i; curmin = val; }
    return val;
  });
  return { value, nummin: nummin + 1 };
}
const think = () => { rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'think' }); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Computer, Table`);
vm.greenFlag(); settle();
const start = calcmove(list('hand'), [0, ...list('seen hazard')], [0, ...list('seen repair')]);
check(list('value').join() === start.value.join() && N('nummin') === start.nummin, `the starting hand is valued ${list('value').join(' ')} and card ${N('nummin')} goes`);

let bad = 0, zeros = 0, dupes = 0;
for (let t = 0; t < 400; t++) {
  const hand = Array.from({ length: HAND }, () => 1 + Math.floor(Math.random() * 3));
  const seenHazard = [0, ...Array.from({ length: 3 }, () => Math.floor(Math.random() * (HAZARDS + 1)))];
  const seenRepair = [0, ...Array.from({ length: 3 }, () => Math.floor(Math.random() * 4))];
  setList('hand', hand); setList('seen hazard', seenHazard.slice(1)); setList('seen repair', seenRepair.slice(1));
  think();
  const want = calcmove(hand, seenHazard, seenRepair);
  if (list('value').join() !== want.value.join() || N('nummin') !== want.nummin) bad++;
  if (want.value.includes(0)) zeros++;
  const first = new Map(); hand.forEach((c, i) => { if (first.has(c) && want.value[first.get(c)] !== want.value[i]) dupes++; first.set(c, i); });
}
check(bad === 0, `400 random hands: every value and the card thrown away match calcmove() (${zeros} hands had a card worth 0)`);
check(dupes > 100, `copies of the same card are worth different amounts, because count[] goes down as the loop walks the hand (${dupes} times)`);

// space: the chosen card is thrown away, counted as seen, and replaced
setList('hand', [1, 1, 1, 2, 3]); setList('seen hazard', [0, 0, 0]); setList('seen repair', [0, 0, 0]); think();
const pick = N('nummin'), kind = list('hand')[pick - 1], seenBefore = list('seen repair')[kind - 1];
press(' '); settle();
check(N('discarded') === kind && list('seen repair')[kind - 1] === seenBefore + 1, `three Gasolines and no Out of Gas seen: the computer throws away card ${pick}, a Gasoline, and counts it as seen`);
finish();
