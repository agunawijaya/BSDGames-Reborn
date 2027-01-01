// Shared test helpers: load golden traces, map original flags to options,
// and drive the engine from a byte string exactly like the C reads stdin.
import { readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { newGame, advance, tick, screenRows } from '../src/engine/game.js';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const goldenDir = join(root, 'tests', 'fixtures', 'golden');

export function loadTrace(file) {
  const lines = gunzipSync(readFileSync(join(goldenDir, file))).toString().split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { header: lines[0], events: lines.slice(1) };
}

export const goldenFiles = () => readdirSync(goldenDir).filter((f) => f.endsWith('.jsonl.gz')).sort();

export function optsFromArgs(seed, args) {
  const o = { seed };
  for (const a of args) {
    for (const ch of a.replace(/^-/, '')) {
      if (ch === 'a') o.startLevel = 4;
      else if (ch === 't') o.autoTeleport = true;
      else if (ch === 'A') o.autoBot = true;
      else if (ch === 'r') o.realTime = true;
      else if (ch === 'j') o.jump = true;
    }
  }
  return o;
}

// The same shape the C harness dumps (scripts/oracle/harness.c).
export function snapshot(e, s, extra) {
  if (e === 'key') return { e, c: extra.c };
  if (e === 'alarm') return { e };
  return {
    e, level: s.level, score: s.score, nr: s.numRobots, ns: s.numScrap, my: [s.my.y, s.my.x],
    dead: s.dead ? 1 : 0, waiting: s.waiting ? 1 : 0, wb: s.waitBonus, count: s.count, running: s.running ? 1 : 0,
    robots: s.robots.map((r) => [r.y, r.x]),
    scrap: s.scrap.slice(0, s.numScrap).map((c) => [c.y, c.x]),
    screen: screenRows(s),
  };
}

// Play a byte string through the engine. Byte 0x01 is a real-time tick
// delivered while the engine waits for a key (as the harness does).
// Returns the dumped events and the final state.
export function play(opts, keys, { onDump, maxTurns = 100000 } = {}) {
  const events = [];
  let i = 0;
  const s = newGame(opts, { onDump: onDump || ((e, st, extra) => events.push(snapshot(e, st, extra))) });
  const next = () => (i < keys.length && keys.charCodeAt(i) !== 1 ? keys.charCodeAt(i++) : null);
  for (let t = 0; t < maxTurns; t++) {
    const r = advance(s, next);
    if (r.status === 'over' || r.status === 'quit') break;
    if (r.status === 'blocked') {
      if (i < keys.length && keys.charCodeAt(i) === 1) { i++; tick(s); if (s.phase !== 'play') break; continue; }
      if (!onDump) events.push({ ...snapshot('eof', s), e: 'eof' });
      break;
    }
  }
  return { s, events, consumed: i };
}
