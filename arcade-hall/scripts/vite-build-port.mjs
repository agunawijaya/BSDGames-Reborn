// Build one Vite port into a directory OUTSIDE the port (ADR-007 D8).
//
//   node --experimental-strip-types scripts/vite-build-port.mjs <portDir> <outDir>
//
// The port's own vite.config.ts is imported directly (Node strips the types in
// memory), so Vite never bundles the config to a temp file next to it. Vite and
// the React plugin resolve from the port's own node_modules, exactly as when the
// port author runs `npm run build`. Differences, all on the hall's side:
//   base './'         relative asset URLs, so the port works under any sub-path
//   outDir            the hall's dist/, never the port's dist/
//   cacheDir          the OS temp dir, never the port's node_modules/.vite
//   no type-check     the port's `tsc --noEmit` step is the port's business

import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { join, dirname, resolve, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { existsSync, readFileSync } from 'node:fs';

const [portDir, outDir] = process.argv.slice(2).map((p) => resolve(p));
if (!portDir || !outDir) { console.error('usage: vite-build-port.mjs <portDir> <outDir>'); process.exit(2); }

const req = createRequire(join(portDir, 'package.json'));
let vitePkg;
try { vitePkg = req.resolve('vite/package.json'); }
catch { console.error(`${portDir}: vite is not installed in the port (run npm ci there once; the hall does not install into ports)`); process.exit(3); }
const viteDir = dirname(vitePkg);
const viteVersion = JSON.parse(readFileSync(vitePkg, 'utf8')).version;
const viteEntry = pathToFileURL(join(viteDir, 'dist', 'node', 'index.js')).href;
const { build } = await import(viteEntry);

const cfgFile = ['vite.config.ts', 'vite.config.mts', 'vite.config.js', 'vite.config.mjs'].map((f) => join(portDir, f)).find(existsSync);
let config = {};
if (cfgFile) {
  const mod = await import(pathToFileURL(cfgFile).href);
  config = mod.default ?? {};
  if (typeof config === 'function') config = await config({ command: 'build', mode: 'production', isSsrBuild: false, isPreview: false });
}
const { test: _test, ...rest } = config;
const t0 = Date.now();
await build({
  ...rest,
  configFile: false,
  root: portDir,
  base: './',
  logLevel: 'warn',
  cacheDir: join(tmpdir(), 'bsd-arcade-hall-vite', basename(dirname(dirname(portDir))) + '-' + basename(portDir)),
  build: { ...(rest.build ?? {}), outDir, emptyOutDir: true, sourcemap: false, reportCompressedSize: false },
});
console.log(`vite ${viteVersion}: ${basename(dirname(dirname(portDir)))}/${basename(portDir)} → ${outDir} (${((Date.now() - t0) / 1000).toFixed(1)} s)`);
