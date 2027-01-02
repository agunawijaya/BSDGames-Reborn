// The rooms on the stage: seven pictures and a morning each, every sculpt they ask for is in models/,
// and the page has a line for every miss.

import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { crypt } from '../src/stage/crypt.mjs';
import { hold } from '../src/stage/hold.mjs';
import { lab } from '../src/stage/lab.mjs';
import { tomb } from '../src/stage/tomb.mjs';
import { voidship } from '../src/stage/void.mjs';

const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const rooms = [hold, lab, tomb, crypt, voidship];
const props = ['skull', 'jackal', 'coffin'];
const models = new URL('../models/', import.meta.url);

for (const room of rooms) {
  test(`${room.name}: eight pictures, each one framed, lit and cast`, () => {
    assert.equal(room.scenes.length, 8);
    for (const scene of room.scenes) {
      for (const key of ['c', 'l', 'f', 'n', 'who', 'key', 'fill']) assert.ok(key in scene, key);
      assert.ok(scene.who.length > 0);
      for (const [name] of scene.who) assert.ok(existsSync(new URL(`${name}.pak`, models)), `models/${name}.pak`);
    }
  });
}

test('no sculpt is left over', () => {
  const used = new Set([...props, ...rooms.flatMap((room) => room.scenes.flatMap(({ who }) => who.map(([name]) => name)))]);
  assert.deepEqual(
    readdirSync(models).filter((f) => !used.has(f.replace('.pak', ''))),
    [],
  );
});

test('the page tells every picture', () => {
  const told = [...page.matchAll(/scenes: \[([\s\S]*?)\n {6}\]/g)].map(([, lines]) => lines.match(/title:/g).length);
  assert.deepEqual(told, [6, 6, 6, 6, 6]);
  assert.equal(page.match(/morning: \{/g).length, 5);
});
