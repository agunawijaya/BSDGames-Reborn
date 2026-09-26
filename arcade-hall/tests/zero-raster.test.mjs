// Zero raster for the hall's own visuals (ADR-007). Architecture, cabinets,
// marquees, lighting, signage and plaques are code: Three.js/WebGL2, GLSL,
// procedural geometry, runtime Canvas, Web Audio synthesis. Web fonts are
// allowed. The one exception — port screenshots from
// bsdgames/*/ports/*/media/ shown on cabinet screens — arrives as data from
// games.json at run time, so no raster path may be *written* in the hall's
// own source.
//
// Scanned: arcade-hall/index.html and everything under arcade-hall/src/
// (vendored libraries included — they must not smuggle in images either).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, extname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = fileURLToPath(new URL('..', import.meta.url));
const RASTER_EXT = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.avif', '.bmp', '.ico', '.tif', '.tiff', '.heic'];
const AUDIO_EXT = ['.mp3', '.wav', '.ogg', '.oga', '.m4a', '.aac', '.flac', '.opus', '.weba'];
const VIDEO_EXT = ['.mp4', '.webm', '.mov'];
const BANNED = [...RASTER_EXT, ...AUDIO_EXT, ...VIDEO_EXT];

function walk(dir, out = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const files = [join(HALL, 'index.html'), ...walk(join(HALL, 'src'))];
const text = files.filter((f) => ['.js', '.mjs', '.html', '.css', '.json', '.glsl', '.svg', '.md'].includes(extname(f)));
const r = (f) => relative(HALL, f).replaceAll('\\', '/');

test('no raster, audio or video files in the hall source', () => {
  const bad = files.filter((f) => BANNED.includes(extname(f).toLowerCase()));
  assert.deepEqual(bad.map(r), []);
});

test('no embedded raster or audio data URIs', () => {
  const hits = [];
  for (const f of text) {
    const s = readFileSync(f, 'utf8');
    const m = s.match(/data:(?:image\/(?!svg\+xml)[a-z0-9.+-]+|audio\/[a-z0-9.+-]+|video\/[a-z0-9.+-]+)/i);
    if (m) hits.push(`${r(f)}: ${m[0]}`);
  }
  assert.deepEqual(hits, []);
});

test('no hard-coded raster/audio file paths in hall code or markup', () => {
  // A quoted string or url() ending in a banned extension, e.g. "wood.jpg", url(noise.png).
  const ext = BANNED.map((e) => e.slice(1)).join('|');
  const quoted = new RegExp(`["'\`(][^"'\`()\\s]*\\.(?:${ext})(?:[?#][^"'\`()\\s]*)?["'\`)]`, 'gi');
  const hits = [];
  for (const f of text) {
    if (r(f).startsWith('src/vendor/')) continue; // library docs/comments may mention formats
    const s = readFileSync(f, 'utf8');
    for (const m of s.matchAll(quoted)) hits.push(`${r(f)}: ${m[0]}`);
  }
  assert.deepEqual(hits, []);
});

test('SVG, if any, is code (no <image> elements inside hall markup)', () => {
  const hits = [];
  for (const f of text) {
    if (r(f).startsWith('src/vendor/')) continue;
    const s = readFileSync(f, 'utf8');
    if (/<image[\s>]/i.test(s)) hits.push(r(f));
  }
  assert.deepEqual(hits, []);
});

test('the only images the hall may display come from port media folders', () => {
  // Every screenshot path the manifest can hand the renderer must be a port screenshot.
  const m = JSON.parse(readFileSync(join(HALL, 'data', 'games.json'), 'utf8'));
  for (const g of m.games) for (const p of g.ports) for (const s of p.screenshots) {
    assert.match(s, /^bsdgames\/[a-z]+\/ports\/[a-z0-9-]+\/media\/[^/]+\.(png|jpe?g|gif|webp|avif)$/i, s);
  }
});
