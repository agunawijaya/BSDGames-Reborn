// Headless harness: load a museum .sb3 into the real Scratch VM (scratch-vm 4.8.115) and drive it.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const VM = require('scratch-vm');
const ScratchStorage = require('scratch-storage');

// the music extension tries to load its instrument sounds; headless there is no audio, and that is fine
process.on('unhandledRejection', (e) => { if (!/No Audio Context/.test(String(e))) throw e; });

export async function loadSb3(file, { doneWhen } = {}) {
  const vm = new VM();
  vm.attachStorage(new (ScratchStorage.default ?? ScratchStorage)());
  vm.setTurboMode(true);
  await vm.loadProject(readFileSync(file));
  const rt = vm.runtime;
  rt.currentStepTime = 1000 / 60; // normally set by vm.start(); we step by hand
  const stage = rt.getTargetForStage();
  const v = (name) => stage.lookupVariableByNameAndType(name, '').value;
  const list = (name) => stage.lookupVariableByNameAndType(name, 'list').value.map(Number);
  const words = (name) => stage.lookupVariableByNameAndType(name, 'list').value.map(String); // a list of text
  // answer a pending "ask and wait": Scratch finishes it in a promise, so give the event loop a turn
  const reply = async (text) => { rt.emit('ANSWER', text); await new Promise((resolve) => setImmediate(resolve)); };
  const step = (frames = 1) => { for (let k = 0; k < frames; k++) rt._step(); };
  const idle = doneWhen ?? (() => Number(v('busy')) === 0);
  const settle = (limit = 4000) => { step(3); for (let k = 0; k < limit; k++) { step(); if (idle()) return k; } return -1; };
  const press = (key) => { vm.postIOData('keyboard', { key, isDown: true }); step(2); vm.postIOData('keyboard', { key, isDown: false }); };
  let failures = 0;
  const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failures++; };
  const finish = () => { console.log(failures ? `${failures} check(s) failed` : 'all checks passed'); process.exit(failures ? 1 : 0); };
  return { vm, rt, stage, v, list, words, reply, step, settle, press, check, finish };
}
