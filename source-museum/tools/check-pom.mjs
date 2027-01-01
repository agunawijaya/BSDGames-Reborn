// Plays pom.sb3 in the real Scratch VM and checks it against pom.c's potm() and main() run in JavaScript:
// the same phase for any day, the same words, and the right dates for famous new and full moons.
//   node tools/check-pom.mjs pom/pom.sb3
import { loadSb3 } from './vm.mjs';
import { C, EPOCH_FROM_2000 } from '../pom/make-sb3.mjs';

const file = process.argv[2] ?? 'pom/pom.sb3';
const { vm, rt, v, reply, settle, press, check, finish } = await loadSb3(file);
const dtor = (deg) => (deg * Math.PI) / 180;
const adj360 = (deg) => { while (deg < 0) deg += 360; while (deg > 360) deg -= 360; return deg; };
function potm(days) { // pom.c, line for line
  const N = adj360((360 * days) / 365.242191);
  const Msol = adj360(N + C.EPSILONg - C.RHOg);
  let Ec = (360 / Math.PI) * C.ECCEN * Math.sin(dtor(Msol));
  const LambdaSol = adj360(N + Ec + C.EPSILONg);
  const l = adj360(13.1763966 * days + C.lzero);
  const Mm = adj360(l - 0.1114041 * days - C.Pzero);
  const Ev = 1.2739 * Math.sin(dtor(2 * (l - LambdaSol) - Mm));
  const Ac = 0.1858 * Math.sin(dtor(Msol)), A3 = 0.37 * Math.sin(dtor(Msol));
  const Mmprime = Mm + Ev - Ac - A3;
  Ec = 6.2886 * Math.sin(dtor(Mmprime));
  const A4 = 0.214 * Math.sin(dtor(2 * Mmprime));
  const lprime = l + Ev + Ec - Ac + A4;
  const V = 0.6583 * Math.sin(dtor(2 * (lprime - LambdaSol)));
  return 50 * (1 - Math.cos(dtor(lprime + V - LambdaSol)));
}
function words(days) { // pom.c main()
  let today = potm(days) + 0.5;
  if (Math.trunc(today) === 100) return 'Full';
  if (!Math.trunc(today)) return 'New';
  const tomorrow = potm(days + 1);
  if (Math.trunc(today) === 50) return tomorrow > today ? 'at the First Quarter' : 'at the Last Quarter';
  today -= 0.5;
  return `${tomorrow > today ? 'Waxing' : 'Waning'} ${today > 50 ? 'Gibbous' : 'Crescent'} (${Math.round(today)}% of Full)`;
}
const daysOf = (iso) => (Date.parse(`${iso}T00:00:00Z`) - Date.parse('2000-01-01T00:00:00Z')) / 86400000 + EPOCH_FROM_2000;
const typeDate = async (iso) => { press('t'); await reply(iso); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 2, `${file} loads: Stage, Sky`);
vm.greenFlag(); settle();
const now = Math.floor((Date.now() - Date.parse('2000-01-01T00:00:00Z')) / 86400000) + EPOCH_FROM_2000;
check(Math.abs(Number(v('days')) - now) <= 1, `the flag starts at today (${v('date')})`);

let worst = 0, wordsBad = [];
for (let k = 0; k < 60; k++) {
  press('ArrowRight'); settle();
  const d = Number(v('days'));
  worst = Math.max(worst, Math.abs(Number(v('phase today')) - potm(d)));
  if (v('message') !== words(d)) wordsBad.push(`${v('date')}: ${v('message')} / ${words(d)}`);
}
check(worst < 1e-6, `60 days in a row: the phase matches potm() (largest difference ${worst.toExponential(1)})`);
check(!wordsBad.length, `and the words match pom.c's main() every day${wordsBad.length ? `: ${wordsBad.slice(0, 2).join('; ')}` : ''}`);

// at midnight UTC on an eclipse day the Moon is still a thin crescent: the new moon comes later that day
const famous = [['2024-04-08', 'nearly new'], ['2017-08-21', 'nearly new'], ['2024-04-24', 'Full'], ['1969-07-20', null], ['2000-01-06', 'nearly new']];
const bad = [];
for (const [iso, want] of famous) {
  await typeDate(iso);
  if (v('date') !== iso || Math.abs(Number(v('days')) - daysOf(iso)) > 1e-9 || v('message') !== words(daysOf(iso)) || (want === 'nearly new' ? Number(v('phase today')) >= 2 : want && v('message') !== want)) bad.push(`${iso}: ${v('date')} ${v('message')}`);
}
check(!bad.length, `typed dates convert both ways and famous moons come out right (the 2017 and 2024 eclipse days under 2%, 2024-04-24 Full)${bad.length ? `: ${bad.join('; ')}` : ''}`);
await typeDate('1969-07-20');
check(/Waxing Crescent/.test(String(v('message'))), `the day of the Moon landing: ${v('message')}`);
press('ArrowUp'); settle();
check(v('date') === '1969-07-27', "the arrows move by days and weeks (↑ = one week later)");
finish();
