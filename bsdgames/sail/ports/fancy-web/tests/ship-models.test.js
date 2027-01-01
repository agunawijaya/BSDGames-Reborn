// The packed ship models and their plans belong together, and the game's shape functions agree
// with them, for every class of ship in the engine's data.

import test from 'node:test';
import assert from 'node:assert/strict';
import { MeshoptDecoder } from '../src/vendor/meshopt_decoder.js';
import { PLANS } from '../src/render/models/plans.js';
import { modelOfClass } from '../src/render/ship-models.js';
import { hullForm, shipDimensions } from '../src/render/hull.js';
import { MAX_PORTS, MAX_SAILS, SPAR_COUNT } from '../src/render/ship-materials.js';

const STRIDE = 24;

test('every class has a model with three masts and the right number of gun decks', () => {
  const decks = { 1: 3, 2: 2, 3: 1, 4: 1, 5: 1, 6: 1 };
  for (const [cls, count] of Object.entries(decks)) {
    const dim = shipDimensions({ class: +cls, guns: 40 });
    assert.equal(dim.masts, 3);
    assert.equal(dim.decks, count);
    assert.ok(PLANS[modelOfClass(+cls).model]);
  }
});

test('a bigger class is a longer ship', () => {
  const guns = { 1: 100, 2: 74, 3: 38, 5: 18, 6: 14 };
  const lengths = Object.entries(guns).map(([cls, n]) => shipDimensions({ class: +cls, guns: n }).L);
  assert.deepEqual(lengths, [...lengths].sort((a, b) => b - a));
});

for (const [name, plan] of Object.entries(PLANS)) {
  test(`${name}: guns in pairs, sails and tables within what the shaders hold`, () => {
    const side = (s) => plan.muzzles.filter((m) => m[3] === s).length;
    assert.equal(side(1), side(-1));
    assert.ok(plan.muzzles.length <= MAX_PORTS);
    assert.ok(plan.sails.length <= MAX_SAILS);
    assert.equal(plan.side.length, plan.rail.length);
    plan.deck.forEach((y, i) => assert.ok(y > plan.keel[i], `deck above the keel at station ${i}`));
  });

  test(`${name}: a point on the side stays within the beam and the height`, () => {
    const cls = { first: 1, second: 2, frigate: 3, sloop: 5, brig: 6 }[name];
    const form = hullForm(shipDimensions({ class: cls, guns: 30 }));
    for (let u = 0; u <= 1; u += 0.05) {
      for (let t = 0; t <= 1; t += 0.1) {
        const p = form.section(u, t);
        assert.ok(p.x >= 0 && p.x <= form.B * 0.53, `half breadth ${p.x} at ${u}, ${t}`);
        assert.ok(p.y >= form.bottom(u) - 1e-6 && p.y <= form.top(u) + 1e-6);
      }
    }
  });

  test(`${name}: the packed model holds three lighter and lighter levels, each part on a known spar`, async () => {
    await MeshoptDecoder.ready;
    const file = Buffer.from((await import(`../src/render/models/${name}.js`)).default, 'base64');
    const headerLength = file.readUInt32LE(0);
    const header = JSON.parse(file.subarray(4, 4 + headerLength).toString('utf8'));
    assert.equal(header.levels.length, 3);
    const counts = header.levels.map((l) => l.indexCount);
    assert.ok(counts[0] > counts[1] && counts[1] > counts[2]);
    const { vertexCount, vertices: [offset, length] } = header.levels[2];
    const out = new Uint8Array(vertexCount * STRIDE);
    MeshoptDecoder.decodeGltfBuffer(out, vertexCount, STRIDE, new Uint8Array(file.subarray(4 + headerLength + offset, 4 + headerLength + offset + length)), 'ATTRIBUTES');
    for (let i = 0; i < vertexCount; i++) {
      assert.ok(out[i * STRIDE + 6] < SPAR_COUNT, 'spar group');
      assert.ok(out[i * STRIDE + 7] <= plan.muzzles.length, 'gun port');
    }
  });
}
