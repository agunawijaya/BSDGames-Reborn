// Shortcut-conflict test: every binding in one table, no key does two things,
// every command the original accepts (move.c:113-196) is reachable.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAME_COMMANDS, NAMED, NUMPAD, UI_KEYS, translate, keyForDelta } from '../src/input/keymap.js';

const ORIGINAL = ' .ykuhlbjnYUHJKLBN>qQwWtT0123456789';

test('every original command is a game binding', () => {
  for (const c of ORIGINAL) {
    assert.ok(c in GAME_COMMANDS, `'${c}' bound`);
    assert.deepEqual(translate({ key: c }), { game: c.charCodeAt(0) }, `'${c}' reaches the engine`);
  }
  assert.deepEqual(translate({ key: 'l', ctrlKey: true }), { game: 12 }, '^L');
  assert.deepEqual(translate({ key: 'Escape' }), { game: 27 }, 'ESC cancels a count in the original');
});

test('port shortcuts never shadow a game command', () => {
  for (const k of Object.keys(UI_KEYS)) {
    assert.ok(!(k in GAME_COMMANDS), `UI key '${k}' collides with a game command`);
    if (k !== 'Escape') assert.deepEqual(translate({ key: k }), { ui: UI_KEYS[k] });
  }
  assert.deepEqual(translate({ key: 'Escape' }, { panelOpen: true }), { ui: 'close' });
});

test('each UI action has exactly one key', () => {
  const seen = new Map();
  for (const [k, a] of Object.entries(UI_KEYS)) {
    assert.ok(!seen.has(a), `${a} bound to both '${seen.get(a)}' and '${k}'`);
    seen.set(a, k);
  }
});

test('arrows, Home/End/PgUp/PgDn and the numpad translate to vi keys; Shift runs', () => {
  const vi = (ev) => String.fromCharCode(translate(ev).game);
  assert.equal(vi({ key: 'ArrowLeft' }), 'h');
  assert.equal(vi({ key: 'ArrowUp', shiftKey: true }), 'K');
  assert.equal(vi({ key: 'Home' }), 'y');
  assert.equal(vi({ key: 'PageDown', shiftKey: true }), 'N');
  for (const [code, k] of Object.entries(NUMPAD)) {
    assert.equal(vi({ key: '7', code }), k, `${code} moves, it does not count`);
  }
  assert.equal(vi({ key: '5', code: 'Numpad5', shiftKey: true }), '>');
  assert.equal(vi({ key: '5', code: 'Digit5' }), '5', 'the top row still types counts');
  for (const k of Object.values(NAMED)) assert.ok(k in GAME_COMMANDS);
});

test('no key maps to two different game bytes', () => {
  const inputs = [
    ...Object.keys(GAME_COMMANDS).map((key) => ({ key })),
    ...Object.keys(NAMED).map((key) => ({ key })),
    ...Object.keys(NAMED).map((key) => ({ key, shiftKey: true })),
    ...Object.keys(NUMPAD).map((code) => ({ key: 'x', code })),
  ];
  const seen = new Map();
  for (const ev of inputs) {
    const id = `${ev.key}|${ev.code || ''}|${ev.shiftKey ? 1 : 0}`;
    const out = JSON.stringify(translate(ev));
    if (seen.has(id)) assert.equal(seen.get(id), out, id);
    seen.set(id, out);
  }
});

test('click deltas map to the eight vi keys and stay', () => {
  assert.equal(keyForDelta(-1, -1), 'y');
  assert.equal(keyForDelta(0, 0), '.');
  assert.equal(keyForDelta(1, 1), 'n');
  assert.equal(keyForDelta(2, 0), null);
});

test('modifier chords are ignored (browser shortcuts stay browser shortcuts)', () => {
  assert.equal(translate({ key: 'r', ctrlKey: true }), null);
  assert.equal(translate({ key: 'h', altKey: true }), null);
  assert.equal(translate({ key: 'F5' }), null);
});
