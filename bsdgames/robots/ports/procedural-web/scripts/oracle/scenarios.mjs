// Scenario definitions for the golden traces (scripts/oracle/capture.mjs).
// Each scenario is a seed (srand(SEED)), command-line flags and the exact
// bytes typed. Key scripts are generated from a fixed PRNG so the file is
// deterministic; the ORIGINAL decides what those bytes do.

function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = (r, s) => s[Math.floor(r() * s.length)];

// A mixed stream of commands. weights: how often each family appears.
function script(seed, n, w = {}) {
  const r = mulberry(seed);
  const fam = {
    move: w.move ?? 10, stay: w.stay ?? 2, run: w.run ?? 1, count: w.count ?? 1,
    tele: w.tele ?? 0.6, junk: w.junk ?? 0.4, wait: w.wait ?? 0, quitno: w.quitno ?? 0.1,
    redraw: w.redraw ?? 0.1, esc: w.esc ?? 0.1, tick: w.tick ?? 0,
  };
  const total = Object.values(fam).reduce((a, b) => a + b, 0);
  let out = '';
  for (let i = 0; i < n; i++) {
    let x = r() * total;
    let f;
    for (const [k, v] of Object.entries(fam)) { if ((x -= v) < 0) { f = k; break; } }
    switch (f) {
      case 'move': out += pick(r, 'hjklyubn'); break;
      case 'stay': out += pick(r, '. '); break;
      case 'run': out += pick(r, 'HJKLYUBN>'); break;
      // counts with single-step moves, stays or teleports (a count on a run
      // hangs the original once the run is blocked: see scenario count-run-hang)
      case 'count': out += String(1 + Math.floor(r() * 6)) + pick(r, 'hjklyubn.t'); break;
      case 'tele': out += pick(r, 'tT'); break;
      case 'junk': out += pick(r, 'xz!?cCeg'); break;
      case 'wait': out += pick(r, 'wW'); break;
      case 'quitno': out += pick(r, 'qQ') + pick(r, 'nN x'); break;
      case 'redraw': out += '\x0c'; break;
      case 'esc': out += String(1 + Math.floor(r() * 4)) + '\x1b' + pick(r, 'hjkl.'); break;
      case 'tick': out += '\x01'; break;
    }
  }
  return out;
}

export const SCENARIOS = [];
const add = (name, seed, args, keys, extra = {}) => SCENARIOS.push({ name, seed, args, keys, ...extra });

for (const seed of [1, 42, 1984, 31337]) add(`moves-s${seed}`, seed, [], script(seed, 220, { run: 0, count: 0, tele: 0.3 }));
for (const seed of [7, 99]) add(`counts-s${seed}`, seed, [], script(seed + 1000, 160, { count: 6, esc: 1 }));
for (const seed of [5, 2024]) add(`runs-s${seed}`, seed, [], script(seed + 2000, 140, { run: 5, move: 4 }));
for (const seed of [11, 12]) add(`teleport-s${seed}`, seed, [], script(seed + 3000, 120, { tele: 6 }));
for (const seed of [3, 17, 23, 404, 555]) add(`wait-s${seed}`, seed, [], script(seed + 4000, 40, {}) + 'w' + script(seed + 4100, 200, { wait: 0.3 }));
for (const seed of [8, 64, 128, 256, 1000, 4242]) add(`mixed-s${seed}`, seed, [], script(seed + 5000, 700, { wait: 0.15 }));
add('quit-no-then-yes', 9, [], 'hjkl' + 'qn' + 'Qx' + 'lll' + 'q' + 'y');
add('uppercase-commands', 13, [], 'hhTllW' + script(13, 60));
for (const seed of [2, 77]) add(`advance-s${seed}`, seed, ['-a'], script(seed + 6000, 400, { wait: 0.3 }));
for (const seed of [6, 60, 600]) add(`autotele-s${seed}`, seed, ['-t'], script(seed + 7000, 500, { wait: 0.05, tele: 0.1 }));
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) add(`autobot-s${seed}`, seed, ['-A', '-j'], '', { timeout: 60 });
add('autobot-advance-s9', 9, ['-A', '-a'], '', { timeout: 60 });
for (const seed of [21, 22]) add(`realtime-s${seed}`, seed, ['-r'], script(seed + 8000, 300, { tick: 3, wait: 0.05 }));
add('autotele-autobot-s31', 31, ['-A', '-t'], '', { timeout: 60 });
add('count-run-hang', 1, [], '99L', {
  timeout: 5,
  note: 'A count in front of a run command loops forever once the run is blocked (move.c:72-75 + 253-258: Running is cleared without reset_count, so the loop re-reads Cnt_move).',
});

// "Smart" scripts: keys chosen by the port's hint planner so the games live
// long enough to reach wait bonuses, the -a advance bonus and later levels.
// Only the KEYS come from the port; the original C decides what they do, and
// tests/golden.test.js checks the engine against that.
async function smartScript(seed, opts, maxKeys) {
  const { newGame, advance } = await import('../../src/engine/game.js');
  const { hint } = await import('../../src/engine/hints.js');
  const s = newGame({ seed, ...opts });
  let keys = '';
  let pending = null;
  const next = () => { const k = pending; pending = null; return k; };
  while (s.phase === 'play' && keys.length < maxKeys) {
    const r = advance(s, next);
    if (r.status !== 'blocked') continue;
    const h = hint(s, { depth: 3 });
    const k = h ? h.advice.key : 't';
    keys += k;
    pending = k.charCodeAt(0);
  }
  return keys;
}
for (const seed of [101, 202, 303]) add(`smart-s${seed}`, seed, [], () => smartScript(seed, {}, 500), { timeout: 60 });
for (const seed of [404, 505]) add(`smart-advance-s${seed}`, seed, ['-a'], () => smartScript(seed, { startLevel: 4 }, 500), { timeout: 60 });
add('smart-autotele-s606', 606, ['-t'], () => smartScript(606, { autoTeleport: true }, 500), { timeout: 60 });
