// build — assemble the whole hall into arcade-hall/dist/, ready for static hosting.
//
//   npm run build                  everything
//   npm run build -- --hall-only   refresh the hall files, keep the ports already in dist/
//
// Output layout mirrors the repository, so every relative path inside a port
// keeps working (ADR-007 D8):
//
//   dist/index.html, src/, data/                 the hall
//   dist/bsdgames/<game>/ports/<port>/           each port (copied, or built by Vite)
//   dist/bsdgames/<game>/{README.md,docs,media}  canonical docs + text captures for the reader
//   dist/docs/…, dist/arcade-hall/docs/…         root docs, ADRs and the hall's own docs
//
// HARD RULE: nothing is written under bsdgames/. The script snapshots every
// file of every built port before and after and fails if anything changed.

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync } from 'node:fs';
import { join, resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { buildManifest, serialize, MANIFEST_PATH } from './build-manifest.mjs';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = resolve(HALL, '..');
const DIST = join(HALL, 'dist');
const HALL_ONLY = process.argv.includes('--hall-only');
const t0 = Date.now();

const log = (...a) => console.log(...a);
const isDir = (p) => existsSync(p) && statSync(p).isDirectory();

function copyTree(src, dst, { skipDirs = new Set(), skipFiles = () => false } = {}) {
  let n = 0;
  if (!isDir(src)) return 0;
  mkdirSync(dst, { recursive: true });
  for (const name of readdirSync(src)) {
    const s = join(src, name), d = join(dst, name);
    if (isDir(s)) { if (!skipDirs.has(name)) n += copyTree(s, d, { skipDirs, skipFiles }); continue; }
    if (skipFiles(name, s)) continue;
    copyFileSync(s, d);
    n++;
  }
  return n;
}
const copyFile = (src, dst) => { if (!existsSync(src)) return false; mkdirSync(dirname(dst), { recursive: true }); copyFileSync(src, dst); return true; };

function snapshot(dir) {
  const out = new Map();
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); const st = statSync(p); if (st.isDirectory()) { if (n !== 'node_modules') walk(p); } else out.set(relative(dir, p), `${st.size}:${st.mtimeMs}`); } };
  walk(dir);
  return out;
}

// 1. The manifest.
const m = buildManifest();
const errors = m.diagnostics.filter((d) => d.level === 'error');
if (errors.length) { for (const e of errors) console.error('manifest error: ' + e.message); process.exit(1); }
writeFileSync(MANIFEST_PATH, serialize(m));
log(`manifest: ${m.counts.total} programs, ${m.counts.ports} ports (${m.counts.releasedPorts} released)`);

// 2. Clean (or keep ports on --hall-only).
if (!HALL_ONLY) rmSync(DIST, { recursive: true, force: true });
mkdirSync(DIST, { recursive: true });

// 3. The hall itself.
copyFile(join(HALL, 'index.html'), join(DIST, 'index.html'));
rmSync(join(DIST, 'src'), { recursive: true, force: true });
const nSrc = copyTree(join(HALL, 'src'), join(DIST, 'src'));
copyFile(MANIFEST_PATH, join(DIST, 'data', 'games.json'));
log(`hall: index.html + ${nSrc} files in src/ + data/games.json`);

// 4. Canonical docs the reader can open, and the original binaries' text captures.
let nDocs = 0;
for (const g of m.games) {
  const gdir = join(REPO, 'bsdgames', g.name);
  for (const f of ['README.md', 'docs/about.md', 'docs/how-to-play.md']) nDocs += copyFile(join(gdir, f), join(DIST, 'bsdgames', g.name, f)) ? 1 : 0;
  const dec = join(gdir, 'docs', 'decisions');
  if (isDir(dec)) for (const f of readdirSync(dec)) if (f.endsWith('.md')) nDocs += copyFile(join(dec, f), join(DIST, 'bsdgames', g.name, 'docs', 'decisions', f)) ? 1 : 0;
  for (const c of g.captures) nDocs += copyFile(join(REPO, c.txt), join(DIST, c.txt)) ? 1 : 0;
}
for (const f of ['heritage.md', 'timeline.md', 'catalog.md', 'progress.md']) nDocs += copyFile(join(REPO, 'docs', f), join(DIST, 'docs', f)) ? 1 : 0;
for (const f of readdirSync(join(REPO, 'docs', 'decisions'))) if (f.endsWith('.md')) nDocs += copyFile(join(REPO, 'docs', 'decisions', f), join(DIST, 'docs', 'decisions', f)) ? 1 : 0;
for (const f of readdirSync(join(HALL, 'docs'))) if (f.endsWith('.md')) nDocs += copyFile(join(HALL, 'docs', f), join(DIST, 'arcade-hall', 'docs', f)) ? 1 : 0;
log(`docs: ${nDocs} files`);

// 4b. The source museum, so each game's "How the code works" link opens inside the hall.
// Its pages, projects, pictures and block editor; not its build tools or node_modules.
rmSync(join(DIST, 'source-museum'), { recursive: true, force: true });
const nMuseum = copyTree(join(REPO, 'source-museum'), join(DIST, 'source-museum'), {
  skipDirs: new Set(['node_modules', 'tools']),
  skipFiles: (name) => /^(package(-lock)?\.json|.*\.log|make-sb3\.mjs|font\.mjs|.*\.project\.json)$/.test(name),
});
if (!existsSync(join(REPO, 'source-museum', 'editor', 'vendor', 'scratch-gui', 'scratch-gui.js'))) {
  console.warn('warning: the block editor is missing (source-museum/editor/vendor/). The museum pages work, but');
  console.warn('         "Open in the block editor" will not. To get it: cd source-museum && npm install && npm run editor:fetch');
}
log(`museum: ${nMuseum} files, ${m.games.filter((g) => g.museum).length} exhibits linked from the hall`);

// 5. Ports.
const report = [];
if (!HALL_ONLY) {
  const DEV_DIRS = new Set(['node_modules', 'tests', 'test-results', 'debug-screenshots', 'scripts', 'docs', 'dist', '.git', 'playwright-report']);
  const DEV_FILES = (name) => ['package-lock.json', '.gitignore', 'playwright.config.ts', 'playwright.config.js', 'AGENTS.md', 'CLAUDE.md'].includes(name) || /\.tsbuildinfo$/.test(name);
  for (const g of m.games) for (const p of g.ports) {
    const src = join(REPO, p.path);
    const dst = join(DIST, p.path);
    if (!p.needsBuild) {
      const n = copyTree(src, dst, { skipDirs: DEV_DIRS, skipFiles: DEV_FILES });
      report.push({ port: `${g.name}/${p.slug}`, how: 'copied', files: n });
      continue;
    }
    const before = snapshot(src);
    const r = spawnSync(process.execPath, ['--experimental-strip-types', '--no-warnings', join(HALL, 'scripts', 'vite-build-port.mjs'), src, dst], { stdio: 'inherit' });
    const after = snapshot(src);
    const changed = [...new Set([...before.keys(), ...after.keys()])].filter((k) => before.get(k) !== after.get(k));
    if (changed.length) { console.error(`BUILD WROTE INTO THE PORT ${p.path}: ${changed.join(', ')}`); process.exit(1); }
    if (r.status !== 0) { report.push({ port: `${g.name}/${p.slug}`, how: 'vite build FAILED', files: 0 }); continue; }
    copyFile(join(src, 'README.md'), join(dst, 'README.md'));
    const n = copyTree(join(src, 'media'), join(dst, 'media'));
    report.push({ port: `${g.name}/${p.slug}`, how: 'built with Vite (port untouched)', files: n });
  }
  for (const r of report) log(`port: ${r.port.padEnd(32)} ${r.how}`);
}

writeFileSync(join(DIST, '.nojekyll'), '');
writeFileSync(join(DIST, 'build-info.json'), JSON.stringify({ counts: m.counts, ports: report, seconds: (Date.now() - t0) / 1000 }, null, 2) + '\n');
const failed = report.filter((r) => /FAILED/.test(r.how));
log(`dist ready in ${((Date.now() - t0) / 1000).toFixed(1)} s → serve it with: npm run serve`);
if (failed.length) { console.error(`${failed.length} port build(s) failed: ${failed.map((f) => f.port).join(', ')}`); process.exit(1); }
