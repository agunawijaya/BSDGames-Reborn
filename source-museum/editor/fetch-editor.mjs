// Refreshes the block editor's runtime in editor/vendor/ (about 80 MB). It is committed to the repo,
// so this is only needed to re-fetch it.
//
//   npm run editor:fetch
//
// The editor is the open-source Scratch GUI, pinned to scratch-gui 4.1.7: the last release under the
// BSD 3-Clause licence (5.0.0 and later are AGPL-3.0). Its licence and trademark notes are copied
// next to it. We do not use the Scratch name or logo for our editor (see the TRADEMARK file).
import { execSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const VERSION = '4.1.7';
const HERE = fileURLToPath(new URL('.', import.meta.url));
const VENDOR = join(HERE, 'vendor');
const GUI = join(VENDOR, 'scratch-gui');

const tmp = mkdtempSync(join(tmpdir(), 'bsd-blocks-'));
console.log(`fetching scratch-gui@${VERSION} ...`);
execSync(`npm pack scratch-gui@${VERSION} --silent`, { cwd: tmp, stdio: ['ignore', 'ignore', 'inherit'] });
execSync(`tar -xzf scratch-gui-${VERSION}.tgz`, { cwd: tmp });
const pkg = join(tmp, 'package');
const license = execSync(`npm view scratch-gui@${VERSION} license`, { encoding: 'utf8' }).trim();
if (!license.startsWith('BSD')) throw new Error(`scratch-gui@${VERSION} is ${license}, expected BSD-3-Clause`);

rmSync(GUI, { recursive: true, force: true });
mkdirSync(GUI, { recursive: true });
for (const f of ['scratch-gui.js', 'extension-worker.js', 'scratch-gui.js.LICENSE.txt', 'extension-worker.js.LICENSE.txt']) copyFileSync(join(pkg, 'dist', f), join(GUI, f));
for (const d of ['static', 'chunks', 'libraries']) cpSync(join(pkg, 'dist', d), join(GUI, d), { recursive: true });
for (const f of ['LICENSE', 'TRADEMARK']) copyFileSync(join(pkg, f), join(GUI, f));
// the block workspace loads its icons from static/blocks-media/ next to the PAGE, not the script
const PAGE_STATIC = join(HERE, 'static');
rmSync(PAGE_STATIC, { recursive: true, force: true });
cpSync(join(pkg, 'dist', 'static', 'blocks-media'), join(PAGE_STATIC, 'blocks-media'), { recursive: true });
for (const d of ['dist']) if (!existsSync(join(pkg, d))) throw new Error('unexpected package layout');

const nm = join(HERE, '..', 'node_modules');
copyFileSync(join(nm, 'react', 'umd', 'react.production.min.js'), join(VENDOR, 'react.production.min.js'));
copyFileSync(join(nm, 'react-dom', 'umd', 'react-dom.production.min.js'), join(VENDOR, 'react-dom.production.min.js'));
rmSync(tmp, { recursive: true, force: true });
console.log(`editor/vendor ready: scratch-gui ${VERSION} (${license}), react 16.14`);
