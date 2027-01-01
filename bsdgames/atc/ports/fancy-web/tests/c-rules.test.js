// Rules checked against atc's update.c, found while building the source museum's atc exhibit.
// Run: node --test tests/c-rules.test.js

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createGame, tick, spawnPlane, STATUS, FEATURE, MAXDIR } from '../src/engine.js';
import { DEFAULT_FIELD } from '../src/playfields.js';

// a quiet sky: no random new planes while a test runs
const quiet = (field = DEFAULT_FIELD) => createGame({ ...field, newplaneMean: 1e12 }, { seed: 1 });

// a jet in the middle of the field, on its way to exit 0
function jet(g, overrides) {
  const plane = {
    planeNo: g.air.length, planeType: 1, letter: 'ABCDEFGH'[g.air.length],
    origType: FEATURE.EXIT, origNo: 0, destType: FEATURE.EXIT, destNo: 0,
    xpos: Math.floor(g.playfield.width / 2), ypos: Math.floor(g.playfield.height / 2),
    altitude: 5, newAltitude: 5, dir: 0, newDir: 0,
    fuel: 99, status: STATUS.MARKED, delayed: false, delayedBeaconNo: -1,
    ticksAlive: 0, spawnTick: 0,
    ...overrides,
  };
  g.air.push(plane);
  return plane;
}

test('circle: MAXDIR - dir, clamped to 2, so heading 7 turns only one step', () => {
  const g = quiet();
  const p = jet(g, { dir: 7, newDir: MAXDIR });
  tick(g);
  assert.equal(p.dir, 0);
  tick(g);
  assert.equal(p.dir, 2);
});

test('the beacon event names the beacon the plane was waiting for', () => {
  const g = quiet();
  const b = g.playfield.beacons[0];
  assert.ok(b, 'the field has a beacon');
  // one step south of the beacon, heading north (dir 0)
  jet(g, { xpos: b.x, ypos: b.y + 1, dir: 0, newDir: 0, delayed: true, delayedBeaconNo: 0 });
  const { events } = tick(g);
  const hit = events.find((e) => e.type === 'beacon');
  assert.ok(hit, 'a beacon event');
  assert.equal(hit.beacon, 0);
});

test('a new plane at an exit is kept 4 away in every axis, altitude included', () => {
  // only exits, so every start is checked
  const field = { ...DEFAULT_FIELD, airports: [] };
  const low = quiet(field);
  for (const e of field.exits) jet(low, { xpos: e.x, ypos: e.y, altitude: 1, newAltitude: 1 });
  assert.ok(spawnPlane(low), 'planes at 1 are 6 below the entry height of 7: a plane may enter');

  const near = quiet(field);
  for (const e of field.exits) jet(near, { xpos: e.x, ypos: e.y, altitude: 4, newAltitude: 4 });
  assert.equal(spawnPlane(near), null, 'planes at 4 are only 3 below: no exit is free');
});
