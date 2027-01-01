// The canonical scenarios (bsdgames/robots/docs/test-scenarios.md), one test
// each, at the engine level. The UI half of T-01, T-02, T-08, T-13, T-14 is
// also driven in the browser by scripts/ui-smoke.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newGame, advance, arrange, liveRobots, screenRows } from '../src/engine/game.js';
import { makeReplay, runReplay, stateHash } from '../src/engine/replay.js';
import { insertScore, parseTable, classicTableLines } from '../src/engine/scores.js';

const keys = (s, str) => {
  let i = 0;
  const next = () => (i < str.length ? str.charCodeAt(i++) : null);
  const ev = [];
  let st;
  for (let n = 0; n < 3000; n++) { const r = advance(s, next); ev.push(...r.events); st = r.status; if (r.status !== 'turn') break; }
  return { ev, st };
};

test('T-01 startup and quit', () => {
  const s = newGame({ seed: 1 });
  assert.equal(liveRobots(s).length, 10);
  assert.ok(screenRows(s).join('').includes('@'));
  assert.equal(keys(s, 'qy').st, 'quit');
});

test('T-02 score storage starts empty and records a game', () => {
  assert.deepEqual(parseTable(''), []);
  assert.deepEqual(parseTable('not json'), []);
  const { table, rank } = insertScore(parseTable('[]'), { score: 30, level: 1, name: 'ken' });
  assert.equal(rank, 0);
  assert.equal(JSON.parse(JSON.stringify(table))[0].score, 30);
});

test('T-03 basic movement: each direction, robots answer', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [11, 30], robots: [[2, 2]] });
  keys(s, 'l');
  assert.deepEqual([s.my.y, s.my.x], [11, 31]);
  assert.deepEqual([liveRobots(s)[0].y, liveRobots(s)[0].x], [3, 3]);
  for (const k of 'hkjyubn') keys(s, k);
  assert.deepEqual([s.my.y, s.my.x], [11, 30]);
});

test('T-04 boundary: moves off the field are refused', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [1, 1], robots: [[20, 50]] });
  keys(s, 'hk');
  assert.deepEqual([s.my.y, s.my.x], [1, 1]);
});

test('T-05 two robots collide: one heap, +20', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[9, 20], [11, 20], [3, 3]] });
  keys(s, '.');
  assert.equal(s.score, 20);
  assert.equal(screenRows(s)[10][21], '*');
});

test('T-06 a robot into scrap: +10', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[10, 19], [3, 3]], heaps: [[10, 21, 2]] });
  keys(s, '..');
  assert.equal(s.score, 10);
});

test('T-07 level clear: level 2 with 20 robots', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[9, 20], [11, 20]] });
  keys(s, '.');
  assert.equal(s.level, 2);
  assert.equal(s.numRobots, 20);
});

test('T-08 death: the epitaph at your square, game over', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[10, 28]] });
  const { ev } = keys(s, 'w');
  assert.ok(ev.some((e) => e.t === 'gameOver'));
  assert.equal(screenRows(s)[10].slice(30, 46), 'AARRrrgghhhh....');
});

test('T-09 teleport: gone from the old square, on an empty one', () => {
  const s = newGame({ seed: 4 });
  const { ev } = keys(s, 't');
  const tp = ev.find((e) => e.t === 'teleport');
  assert.ok(tp);
  assert.equal(screenRows(s)[tp.from.y][tp.from.x] === '@', tp.from.y === tp.to.y && tp.from.x === tp.to.x);
});

test('T-10 wait: robots move on their own; the wait bonus is paid at the level end', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[9, 18], [11, 18], [3, 26], [3, 34]], heaps: [] });
  const { ev } = keys(s, 'w');
  const b = ev.find((e) => e.t === 'bonus');
  assert.ok(b && b.kind === 'wait' && b.amount === 4, JSON.stringify(ev.filter((e) => e.t !== 'robots')));
});

test('T-11 auto-teleport (-t) instead of certain death', () => {
  const s = arrange(newGame({ seed: 5, autoTeleport: true }), { my: [11, 30], robots: [[10, 30], [12, 30]] });
  const r = advance(s, () => null);
  assert.ok(r.events.some((e) => e.t === 'teleport' && e.auto));
});

test('T-12 advance mode (-a): level 4, +600 when level 4 is cleared', () => {
  const s = newGame({ seed: 2, startLevel: 4 });
  assert.equal(s.level, 4);
  assert.equal(s.score, 0, 'the original pays the bonus on clearing, not at the start');
  arrange(s, { my: [10, 30], robots: [[9, 20], [11, 20]] });
  keys(s, '.');
  assert.equal(s.score, 620);
});

test('T-13 auto-bot (-A) plays by itself', () => {
  const s = newGame({ seed: 8, autoBot: true });
  let turns = 0;
  while (s.phase === 'play' && turns < 20000) { assert.notEqual(advance(s, () => null).status, 'blocked'); turns++; }
  assert.equal(s.phase, 'over');
  assert.ok(turns > 5);
});

test('T-14 score screen in the original format', () => {
  const lines = classicTableLines([{ score: 250, name: 'ken', level: 3 }, { score: 120, name: 'zoulas', level: 2, autoBot: true }]);
  // score.c:165  "%5.5s %5.5s %-9.9s %-8.8s %5.5s"
  assert.equal(lines[0], [' Rank', 'Score', 'User'.padEnd(9), ' '.padEnd(8), 'Level'].join(' '));
  // score.c:174  "%5ld %5d %-8.8s %-9.9s %5d"
  assert.equal(lines[1], ['    1', '  250', 'ken'.padEnd(8), ''.padEnd(9), '    3'].join(' '));
  assert.equal(lines[2], ['    2', '  120', 'zoulas'.padEnd(8), '(autobot)', '    2'].join(' '));
});

test('R-01 same seed, same layout', () => {
  assert.equal(stateHash(newGame({ seed: 42 })), stateHash(newGame({ seed: 42 })));
});

test('R-02 replay from the log ends in the same state', () => {
  const s = newGame({ seed: 77 });
  keys(s, 'lllkkkyyytllll.....jjjj');
  const again = runReplay(makeReplay(s));
  assert.equal(stateHash(again.state), stateHash(s));
});
