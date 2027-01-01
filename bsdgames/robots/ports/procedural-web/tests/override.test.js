// Override flags (port ADR 006): each one does what it says, marks the game
// cheated, and with every flag off the engine is the baseline, turn for turn.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newGame, advance, arrange, setCheat, skipLevel, setLevel, liveRobots, eaten, overrideActive, DEFAULT_CHEATS,
} from '../src/engine/game.js';
import { stateHash } from '../src/engine/replay.js';
import { insertScore } from '../src/engine/scores.js';
import { goldenFiles, loadTrace, optsFromArgs, play } from './helpers.js';

const keys = (s, str) => {
  let i = 0;
  const next = () => (i < str.length ? str.charCodeAt(i++) : null);
  const ev = [];
  for (let n = 0; n < 3000; n++) { const r = advance(s, next); ev.push(...r.events); if (r.status !== 'turn') break; }
  return ev;
};

test('invulnerable: a robot that would land on you stays where it was; w cannot kill', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[10, 29], [3, 3]] });
  setCheat(s, 'invulnerable', true);
  keys(s, '.');
  assert.equal(s.dead, false);
  assert.deepEqual([liveRobots(s)[0].y, liveRobots(s)[0].x], [10, 29]);
  keys(s, 'w');
  assert.equal(s.dead, false);
  assert.equal(s.waiting, false, 'a wait that can no longer change anything stops');
  assert.equal(s.cheated, true);
});

test('invulnerable: you may step next to robots', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[10, 32]] });
  setCheat(s, 'invulnerable', true);
  keys(s, 'l');
  assert.deepEqual([s.my.y, s.my.x], [10, 31]);
  assert.equal(s.dead, false);
});

test('safe teleports never land within reach of a robot', () => {
  for (let seed = 1; seed <= 30; seed++) {
    const s = newGame({ seed, startLevel: 4 });
    setCheat(s, 'safeTeleport', true);
    for (let k = 0; k < 10 && s.phase === 'play'; k++) {
      const ev = keys(s, 't');
      const tp = ev.find((e) => e.t === 'teleport');
      assert.ok(tp);
      assert.equal(s.dead, false, `seed ${seed}`);
    }
  }
});

test('freeze: robots hold still, nothing is covered, and waits and > end', () => {
  const s = arrange(newGame({ seed: 1 }), { my: [10, 30], robots: [[10, 29]] });
  setCheat(s, 'freezeRobots', true);
  assert.equal(eaten(s, 10, 30), false);
  keys(s, '.');
  assert.deepEqual([liveRobots(s)[0].y, liveRobots(s)[0].x], [10, 29]);
  keys(s, 'w');
  assert.equal(s.waiting, false);
  const ev = keys(s, '>');
  assert.ok(ev.filter((e) => e.t === 'robots').length <= 2, '> stops instead of looping forever');
});

test('skip level and set level', () => {
  const s = newGame({ seed: 1 });
  skipLevel(s);
  assert.equal(s.level, 2);
  assert.equal(s.numRobots, 20);
  assert.equal(s.score, 0, 'skipped robots are not scored');
  setLevel(s, 7);
  assert.equal(s.level, 7);
  assert.equal(s.numRobots, 40);
  assert.equal(s.cheated, true);
});

test('cheated games never enter the high-score table', () => {
  const { table, rank } = insertScore([], { score: 500, cheated: true });
  assert.equal(rank, -1);
  assert.equal(table.length, 0);
  assert.equal(insertScore([], { score: 500 }).rank, 0);
});

test('overrideActive reflects the flags', () => {
  const s = newGame({ seed: 1 });
  assert.equal(overrideActive(s), false);
  setCheat(s, 'revealTurns', 3);
  assert.equal(overrideActive(s), true);
  setCheat(s, 'revealTurns', 0);
  assert.equal(overrideActive(s), false);
  assert.equal(s.cheated, true, 'once cheated, always cheated');
  assert.throws(() => setCheat(s, 'noclip', true));
});

test('all flags off = baseline: golden traces replay identically with the flags toggled on and off first', () => {
  for (const file of goldenFiles()) {
    const { header } = loadTrace(file);
    if (header.status === 'hang') continue;
    const opts = optsFromArgs(header.seed, header.args);
    const plain = [];
    play(opts, header.keys, { onDump: (e, s) => { if (e === 'turn' || e === 'level' || e === 'tick') plain.push(stateHash(s)); } });
    const toggled = [];
    let first = true;
    play(opts, header.keys, {
      onDump: (e, s) => {
        if (first) { for (const k of Object.keys(DEFAULT_CHEATS)) { setCheat(s, k, k === 'revealTurns' ? 5 : true); setCheat(s, k, k === 'revealTurns' ? 0 : false); } first = false; }
        if (e === 'turn' || e === 'level' || e === 'tick') toggled.push(stateHash(s));
      },
    });
    assert.deepEqual(toggled, plain, header.name);
  }
});
