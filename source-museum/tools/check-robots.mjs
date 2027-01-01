// Loads a museum .sb3 into the real Scratch VM (scratch-vm 4.8.115, headless) and plays it.
// Checks that the project loads, that the rules behave like robots' move_robs.c, and that the
// bookkeeping (alive count, score) never drifts over many random turns.
//
//   node tools/check-sb3.mjs robots/robots.sb3
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const VM = require('scratch-vm');

const file = process.argv[2] ?? 'robots/robots.sb3';
const vm = new VM();
const ScratchStorage = require('scratch-storage');
vm.attachStorage(new (ScratchStorage.default ?? ScratchStorage)());
vm.setTurboMode(true);
await vm.loadProject(readFileSync(file));
const rt = vm.runtime;
rt.currentStepTime = 1000 / 60; // normally set by vm.start(); stepping by hand instead
const stage = rt.getTargetForStage();
const v = (name) => stage.lookupVariableByNameAndType(name, '').value;
const list = (name) => stage.lookupVariableByNameAndType(name, 'list').value.map(Number);
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failures++; };

const step = (frames = 1) => { for (let k = 0; k < frames; k++) rt._step(); };
const settle = (limit = 4000) => { step(3); for (let k = 0; k < limit; k++) { step(); if (Number(v('busy')) === 0 || Number(v('gameover')) === 1) return k; } return -1; };
const press = (key) => { vm.postIOData('keyboard', { key, isDown: true }); step(2); vm.postIOData('keyboard', { key, isDown: false }); };

check(rt.targets.filter((t) => t.isOriginal).length === 3, `${file} loads: Stage, You, Robot`);
vm.greenFlag();
check(settle() >= 0, 'green flag: level 1 is set up');
check(Number(v('level')) === 1 && list('robot x').length === 5, `level 1 has 5 robots (has ${list('robot x').length})`);
const clones = () => rt.targets.filter((t) => !t.isOriginal && t.sprite.name === 'Robot').length;
check(clones() === 5, `one Robot clone per robot (${clones()})`);

// one wait turn: every live robot steps one cell closer on each axis (the two-line sign() AI)
const before = { x: list('robot x'), y: list('robot y'), alive: list('robot alive') };
const px = Number(v('px')), py = Number(v('py'));
press(' ');
settle();
const sign = (d) => (d > 0) - (d < 0);
let movedRight = true;
before.x.forEach((x, k) => {
  if (!before.alive[k]) return;
  if (list('robot x')[k] !== x + sign(px - x) || list('robot y')[k] !== before.y[k] + sign(py - before.y[k])) movedRight = false;
});
check(movedRight, 'a wait turn moves every robot one step toward you (x += sign(dx), y += sign(dy))');

// many random turns: the bookkeeping must hold
let turns = 0, broken = '';
const keys = ['h', 'j', 'k', 'l', 'y', 'u', 'b', 'n', ' ', 't'];
for (let game = 0; game < 6; game++) {
  vm.greenFlag(); settle();
  for (let t = 0; t < 80 && Number(v('gameover')) === 0; t++) {
    press(keys[(game * 7 + t * 3) % keys.length]); settle(); turns++;
    const alive = list('robot alive'), dead = alive.filter((a) => a === 0).length;
    if (Number(v('alive')) !== alive.filter((a) => a === 1).length) broken ||= `alive counter ${v('alive')} vs lists`;
    if (Number(v('gameover')) === 0 && (Number(v('px')) < 0 || Number(v('px')) > 19 || Number(v('py')) < 0 || Number(v('py')) > 14)) broken ||= 'player left the board';
    const xs = list('robot x'), ys = list('robot y');
    xs.forEach((x, k) => { if (alive[k] === 1 && xs.some((x2, m) => m !== k && x2 === x && ys[m] === ys[k])) broken ||= 'two robots share a cell and one is still alive'; });
    void dead;
  }
}
check(!broken, `${turns} random turns: counters, board edges and wrecks stay consistent${broken ? ` (${broken})` : ''}`);
check(Number(v('score')) % 10 === 0, `score counts 10 per wreck (${v('score')})`);

// a careful player: pick a move no robot can reach next turn, prefer waiting (robots crash into each other)
const MOVES = [[' ', 0, 0], ['h', -1, 0], ['l', 1, 0], ['k', 0, -1], ['j', 0, 1], ['y', -1, -1], ['u', 1, -1], ['b', -1, 1], ['n', 1, 1]];
function choose() {
  const px = Number(v('px')), py = Number(v('py'));
  const xs = list('robot x'), ys = list('robot y'), alive = list('robot alive');
  for (const [key, dx, dy] of MOVES) {
    const nx = px + dx, ny = py + dy;
    if (nx < 0 || nx > 19 || ny < 0 || ny > 14) continue;
    if (xs.some((x, k) => x === nx && ys[k] === ny)) continue; // a robot or a heap is there
    const caught = xs.some((x, k) => alive[k] === 1 && x + sign(nx - x) === nx && ys[k] + sign(ny - ys[k]) === ny);
    if (!caught) return key;
  }
  return 't';
}
vm.greenFlag(); settle();
let smartTurns = 0, maxLevel = 1, wrecksSeen = 0, drift = '';
for (let t = 0; t < 600; t++) {
  if (Number(v('gameover')) === 1) { vm.greenFlag(); settle(); }
  const scoreBefore = Number(v('score'));
  press(choose()); settle(); smartTurns++;
  wrecksSeen += (Number(v('score')) - scoreBefore) / 10;
  maxLevel = Math.max(maxLevel, Number(v('level')));
  const alive = list('robot alive');
  if (Number(v('alive')) !== alive.filter((a) => a === 1).length) drift ||= 'alive counter';
  if (Number(v('score')) !== 10 * alive.filter((a) => a === 0).length && Number(v('level')) === 1 && Number(v('gameover')) === 0) drift ||= 'score vs wrecks on level 1';
}
check(wrecksSeen > 0, `careful play wrecks robots by making them collide (${wrecksSeen} wrecks in ${smartTurns} turns)`);
check(maxLevel >= 2, `clearing every robot starts the next level (reached level ${maxLevel})`);
check(!drift, `counters stay right through level changes${drift ? ` (${drift})` : ''}`);
console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
process.exit(failures ? 1 : 0);
