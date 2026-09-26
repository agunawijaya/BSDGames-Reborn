// Copies the hall's third-party runtime modules from node_modules into
// src/vendor/ so the hall itself stays zero-build (ADR-007 §Stack).
// Run once after bumping a version in package.json:  npm run vendor
//
// Vendored: Three.js (core + the few addons the hall uses, with their
// relative imports resolved recursively) and marked (Markdown renderer
// for the canonical docs panel). Both MIT; licences are copied alongside.

import { mkdirSync, readFileSync, writeFileSync, copyFileSync, existsSync } from 'node:fs';
import { dirname, join, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const NM = join(HALL, 'node_modules');
const OUT = join(HALL, 'src', 'vendor');

const THREE = join(NM, 'three');
const ADDONS = [
  'postprocessing/EffectComposer.js',
  'postprocessing/RenderPass.js',
  'postprocessing/ShaderPass.js',
  'postprocessing/UnrealBloomPass.js',
  'postprocessing/OutputPass.js',
  'geometries/RoundedBoxGeometry.js',
  'utils/BufferGeometryUtils.js',
  'postprocessing/FXAAPass.js',
];

function copy(src, dst) {
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
  console.log('  ' + relative(HALL, dst).replaceAll('\\', '/'));
}

// Core build + licence.
const version = JSON.parse(readFileSync(join(THREE, 'package.json'), 'utf8')).version;
console.log(`three ${version}`);
for (const f of ['three.module.js', 'three.core.js']) copy(join(THREE, 'build', f), join(OUT, 'three', f));
copy(join(THREE, 'LICENSE'), join(OUT, 'three', 'LICENSE'));

// Addons, following relative imports so nothing is missing at run time.
const seen = new Set();
function vendorAddon(rel) {
  if (seen.has(rel)) return;
  seen.add(rel);
  const src = join(THREE, 'examples', 'jsm', rel);
  if (!existsSync(src)) throw new Error('missing addon ' + rel);
  copy(src, join(OUT, 'three', 'addons', rel));
  const code = readFileSync(src, 'utf8');
  for (const m of code.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)) {
    const next = relative(join(THREE, 'examples', 'jsm'), resolve(dirname(src), m[1])).replaceAll('\\', '/');
    vendorAddon(next);
  }
}
ADDONS.forEach(vendorAddon);

// marked (ESM build) + licence.
const markedPkg = JSON.parse(readFileSync(join(NM, 'marked', 'package.json'), 'utf8'));
console.log(`marked ${markedPkg.version}`);
copy(join(NM, 'marked', 'lib', 'marked.esm.js'), join(OUT, 'marked', 'marked.esm.js'));
copy(join(NM, 'marked', 'LICENSE.md'), join(OUT, 'marked', 'LICENSE.md'));

writeFileSync(join(OUT, 'VERSIONS.json'), JSON.stringify({ three: version, marked: markedPkg.version }, null, 2) + '\n');
console.log('done');
