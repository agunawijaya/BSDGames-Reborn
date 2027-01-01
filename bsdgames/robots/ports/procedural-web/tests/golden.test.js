// Golden tests: the engine against the ORIGINAL C.
// tests/fixtures/golden/*.jsonl.gz were written by scripts/oracle/capture.mjs,
// which runs the unmodified upstream source (fake curses + scripted stdin +
// srand(SEED)). Every event — each key read, each make_level, each
// move_robots, the epitaph — is compared field by field, including the whole
// 80x24 screen, so the classic view is the original's screen byte for byte.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { goldenFiles, loadTrace, optsFromArgs, play } from './helpers.js';

const STOP = new Set(['end', 'quit', 'eof', 'exit']);

for (const file of goldenFiles()) {
  const { header, events: want } = loadTrace(file);
  if (header.status === 'hang') continue; // tested in commands.test.js
  test(`golden: ${header.name} (seed ${header.seed} ${header.args.join(' ')})`, () => {
    const { events: got } = play(optsFromArgs(header.seed, header.args), header.keys);
    let n = 0;
    for (const w of want) {
      if (w.e === 'exit') break;
      const g = got[n++];
      assert.ok(g, `engine stopped early; C still had ${w.e} at event ${n - 1}`);
      if (w.e !== g.e) assert.fail(`event ${n - 1}: C ${w.e}, engine ${g.e}`);
      for (const k of Object.keys(w)) {
        if (k === 'screen') {
          for (let y = 0; y < 24; y++) {
            if (w.screen[y] !== g.screen[y]) assert.fail(`event ${n - 1} (${w.e}) screen row ${y}\nC:      |${w.screen[y]}|\nengine: |${g.screen[y]}|`);
          }
        } else assert.deepEqual(g[k], w[k], `event ${n - 1} (${w.e}) field ${k}`);
      }
      if (STOP.has(w.e)) break;
    }
    assert.ok(n > 0);
  });
}
