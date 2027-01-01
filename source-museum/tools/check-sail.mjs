// Plays sail.sb3 in the real Scratch VM and checks every speed against sail/game.c's maxmove(), for all three
// ships, every wind strength and direction, battle and full sails.
//   node tools/check-sail.mjs sail/sail.sb3
import { loadSb3 } from './vm.mjs';
import { WET, SHIPS } from '../sail/make-sb3.mjs';

const file = process.argv[2] ?? 'sail/sail.sb3';
const { vm, rt, v, list, settle, press, check, finish } = await loadSb3(file);
function maxmove(ship, dir, winddir, windspeed, full) { // game.c, rigging intact
  const w = WET[windspeed][ship.cls - 1];
  let Move = full ? ship.fs : ship.bs;
  if (dir === winddir) Move -= 1 + w[1];
  else if ([2, -2, 6, -6].includes(dir - winddir)) Move -= 1 + w[2];
  else if ([3, -3, 5, -5].includes(dir - winddir)) Move = (full ? 2 : 1) - w[3];
  else if ([4, -4].includes(dir - winddir)) Move = 0;
  else Move -= w[0];
  return Move < 0 ? 0 : Move;
}
const same = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);

check(rt.targets.filter((t) => t.isOriginal).length === 4, `${file} loads: Stage, Rose, Ship, Wind`);
vm.greenFlag(); settle();
// go through everything with the keys: s = ship, w = wind direction, up/down = wind strength, f = sails
let combos = 0, bad = [];
for (let sh = 0; sh < 3; sh++) {
  for (let full = 0; full < 2; full++) {
    for (let wd = 0; wd < 8; wd++) {
      while (Number(v('windspeed')) > 0) { press('ArrowDown'); settle(); }
      for (let ws = 0; ws <= 6; ws++) {
        const ship = SHIPS[Number(v('ship')) - 1];
        const want = [1, 2, 3, 4, 5, 6, 7, 8].map((d) => maxmove(ship, d, Number(v('winddir')), Number(v('windspeed')), Number(v('full')) === 1));
        combos++;
        if (!same(list('speeds'), want)) bad.push(`${ship.name} wind ${v('windspeed')} to ${v('winddir')} full ${v('full')}: ${list('speeds')} vs ${want}`);
        press('ArrowUp'); settle();
      }
      press('w'); settle();
    }
    press('f'); settle();
  }
  press('s'); settle();
}
check(!bad.length && combos === 336, `${combos} situations (3 ships x 2 sail settings x 8 wind directions x 7 strengths) give maxmove()'s speeds in all 8 headings${bad.length ? `: ${bad.slice(0, 2).join('; ')}` : ''}`);

// the lesson in one case: a frigate in a moderate breeze
const frigate = SHIPS[1];
const rose = [1, 2, 3, 4, 5, 6, 7, 8].map((d) => maxmove(frigate, d, 5, 3, false));
check(rose[4 - 1] === Math.max(...rose) && rose[0] === 0, `frigate, moderate breeze blowing to the south: fastest on a broad reach (${rose.join(' ')}), nothing heading north into the wind`);
const heading = Number(v('dir'));
press('ArrowRight'); settle();
check(Number(v('dir')) === (heading % 8) + 1, 'the arrows turn the ship one point at a time');
finish();
