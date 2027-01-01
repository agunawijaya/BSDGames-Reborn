// Port ADR 002: zero raster (and zero audio) assets.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync, rmSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { scan } from '../scripts/check-no-raster.mjs';
import { root } from './helpers.js';

test('the port ships no image or audio files and loads none', () => {
  const problems = scan(root);
  assert.deepEqual(problems, [], problems.join('\n'));
});

test('the scanner catches files and loader calls', () => {
  const dir = mkdtempSync(join(tmpdir(), 'robots-raster-'));
  try {
    mkdirSync(join(dir, 'src'));
    writeFileSync(join(dir, 'src', 'wood.jpg'), 'x');
    writeFileSync(join(dir, 'src', 'a.js'), 'const t = new THREE.TextureLoader().load("grain");');
    writeFileSync(join(dir, 'src', 'b.js'), 'const i = new Image(); i.src = "type.png";');
    writeFileSync(join(dir, 'src', 'c.js'), 'const u = "data:image/png;base64,AAAA";');
    writeFileSync(join(dir, 'index.html'), '<div style="background:url(paper.webp)"></div>');
    const found = scan(dir);
    for (const f of ['wood.jpg', 'a.js', 'b.js', 'c.js', 'index.html']) assert.ok(found.some((p) => p.includes(f)), f);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
