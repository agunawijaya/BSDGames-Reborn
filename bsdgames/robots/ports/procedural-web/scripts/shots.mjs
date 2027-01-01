#!/usr/bin/env node
// README screenshots -> media/. GPU set first, then CPU-only and no-WebGL.
//   node scripts/shots.mjs
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const media = join(here, '..', 'media');
const run = (env, ...jobs) => execFileSync(process.execPath, [join(here, 'snap.mjs'), media, ...jobs], { stdio: 'inherit', env: { ...process.env, ...env } });

run({},
  '01-start=start', '02-preview=preview', '03-chain=chain', '04-teleport=teleport', '05-crowded=crowded',
  '06-death-proof=death', '07-level=level', '08-classic=classic', '09-split=split', '10-hints=hints',
  '11-override=override', '12-hunter=hunter', '13-colorblind=colorblind', '14-contrast=contrast', '15-replay=replay');
run({ GPU: 'cpu' }, '16-cpu-lite=crowded');
run({ GPU: 'nogl' }, '17-no-webgl=classic');
