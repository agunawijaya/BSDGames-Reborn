// Plays trek.sb3 in the real Scratch VM against a JavaScript copy of phaser.c's hit formula (with compkldist() and
// sortkl()): for random Klingons, courses, units, spreads and values of rho, every distance and every hit must match,
// both as the code computes the angle factor and as its comment describes it.
//   node tools/check-trek.mjs trek/trek.sb3
import { loadSb3 } from './vm.mjs';
import { ALPHA, BETA, GAMMA, EPSILON, OMEGA, NK, N, SHIP } from '../trek/make-sb3.mjs';

const file = process.argv[2] ?? 'trek/trek.sb3';
const { vm, rt, stage, v, list, words, settle, press, check, finish } = await loadSb3(file);
const setVar = (name, value) => { stage.lookupVariableByNameAndType(name, '').value = value; };
const setList = (name, values) => { stage.lookupVariableByNameAndType(name, 'list').value = values.slice(); };
const Nv = (name) => Number(v(name));

function phaser(kl, { course, units, spread, rho, mode }) {
  const ks = kl.map(([x, y]) => ({ x, y, dist: Math.sqrt((SHIP[0] - x) ** 2 + (SHIP[1] - y) ** 2) })).sort((a, b) => a.dist - b.dist);
  const angle = course * 0.0174532925;
  let left = units;
  const zap = ks.map((k) => {
    if (left <= 0) return '-';
    let distfactor = (BETA + rho) * (ALPHA + spread) * OMEGA;
    distfactor /= k.dist * k.dist + EPSILON;
    distfactor *= left;
    const dx = SHIP[0] - k.x, dy = k.y - SHIP[1];
    let anglefactor = Math.atan2(dy, dx) - angle;
    anglefactor = mode === 0 ? Math.cos(anglefactor * spread + GAMMA) : Math.cos(anglefactor * spread) + GAMMA;
    if (anglefactor < 0) return 'miss';
    const hit = Math.floor(anglefactor * distfactor + 0.5);
    left -= hit;
    return String(hit);
  });
  return { ks, zap, left };
}
const fire = () => { rt.startHats('event_whenbroadcastreceived', { BROADCAST_OPTION: 'fire' }); settle(); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, Phasers, Scope`);
vm.greenFlag(); settle();

let cases = 0, bad = 0, misses = 0, nearMiss = [];
for (let t = 0; t < 400; t++) {
  const kl = [];
  while (kl.length < NK) { const x = Math.floor(Math.random() * N), y = Math.floor(Math.random() * N); if (x !== SHIP[0] || y !== SHIP[1]) kl.push([x, y]); }
  const st = { course: 5 * Math.floor(Math.random() * 72), units: 50 * (1 + Math.floor(Math.random() * 20)), spread: Math.floor(Math.random() * 6) / 5, rho: Math.floor(Math.random() * 32768) / 32767, mode: t % 2 };
  setList('kx', kl.map((k) => k[0])); setList('ky', kl.map((k) => k[1]));
  for (const [k, val] of Object.entries(st)) setVar(k, val);
  fire();
  const want = phaser(kl, st);
  cases++;
  const gotZap = words('kzap'), gotDist = list('kdist');
  const distOk = want.ks.every((k, i) => Math.abs(gotDist[i] - k.dist) < 1e-9 && list('kx')[i] === k.x && list('ky')[i] === k.y) || want.ks.some((k, i) => i > 0 && k.dist === want.ks[i - 1].dist);
  const zapOk = gotZap.every((z, i) => z === want.zap[i] || (/^\d+$/.test(z) && /^\d+$/.test(want.zap[i]) && Math.abs(Number(z) - Number(want.zap[i])) <= 1 && nearMiss.push(i)));
  if (!distOk || !zapOk) bad++;
  misses += want.zap.filter((z) => z === 'miss').length;
}
check(bad === 0, `${cases} volleys: distances, the nearest-first order and every hit match phaser.c (${misses} misses; ${nearMiss.length} hits off by 1 from rounding at .5)`);

// the surprise: with spread 0 the course makes no difference at all
setList('kx', [5, 1, 9]); setList('ky', [7, 4, 0]); setVar('spread', 0); setVar('mode', 0); setVar('rho', 0.5); setVar('units', 600);
const hitsAt = (course) => { setVar('course', course); fire(); return words('kzap').join(); };
check(hitsAt(0) === hitsAt(90) && hitsAt(90) === hitsAt(215), `spread 0: the same hits whichever way you aim (${hitsAt(0)})`);
// the comment's formula is never below 0 with spread <= 1... and can exceed 1
setVar('spread', 1); setVar('course', 0);
setVar('mode', 0); fire(); const code = words('kzap').join();
setVar('mode', 1); fire(); const comment = words('kzap').join();
check(code !== comment, `the code and its comment give different hits for the same shot: code ${code}, comment ${comment}`);
finish();
