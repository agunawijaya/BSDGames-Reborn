#!/usr/bin/env node
// Golden traces from the ORIGINAL robots C code.
//   node scripts/oracle/capture.mjs [path-to-BSDGames/robots]
// Needs WSL (or Linux) with gcc. Builds scripts/oracle/harness.c against the
// unmodified upstream source, plays every scenario below with a fixed seed
// (srand(getpid()) -> srand(SEED)) and a scripted key stream, and writes one
// gzipped JSONL trace per scenario to tests/fixtures/golden/. The engine
// tests replay the same bytes and compare state and screen after every event.
//
// The source path defaults to the repo convention (BSDGames-master/robots
// next to the repo's top-level folders); it is never committed.
import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import { SCENARIOS } from './scenarios.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const port = resolve(here, '..', '..');
const src = resolve(process.argv[2] || join(port, '..', '..', '..', '..', 'BSDGames-master', 'robots'));
if (!existsSync(join(src, 'move_robs.c'))) {
  console.error(`upstream robots source not found at ${src}\nget it from https://github.com/vattam/BSDGames`);
  process.exit(1);
}
const onWindows = process.platform === 'win32';
// wsl.exe mangles backslashes in arguments, so map drive paths by hand.
const toUnix = (p) => (onWindows ? p.replace(/^([A-Za-z]):/, (_, d) => `/mnt/${d.toLowerCase()}`).replace(/\\/g, '/') : p);
const sh = (cmd, input) => execFileSync(onWindows ? 'wsl' : 'sh', onWindows ? ['-e', 'sh', '-c', cmd] : ['-c', cmd], { input, maxBuffer: 1 << 30 });

const bin = '/tmp/robots-oracle';
sh(`sh '${toUnix(join(here, 'make-oracle.sh'))}' '${toUnix(src)}' ${bin}`);

const out = join(port, 'tests', 'fixtures', 'golden');
mkdirSync(out, { recursive: true });
const only = process.env.ONLY;
for (const sc of SCENARIOS) {
  if (only && !sc.name.includes(only)) continue;
  if (typeof sc.keys === 'function') sc.keys = await sc.keys();
  const args = sc.args.map((a) => `'${a}'`).join(' ');
  const tmo = sc.timeout || 20;
  let trace = '';
  let status = 'ok';
  try {
    trace = sh(`rm -f /tmp/o.jsonl; SEED=${sc.seed} DUMP=/tmp/o.jsonl timeout ${tmo} ${bin} ${args} >/dev/null 2>&1; echo "rc=$?" >&2; cat /tmp/o.jsonl`, sc.keys).toString();
  } catch (e) {
    status = `error ${e.status}`;
    trace = e.stdout ? e.stdout.toString() : '';
  }
  const lines = trace.split('\n').filter(Boolean);
  // A timeout (the C hangs) leaves no "eof"/"exit" line: record it.
  const last = lines.length ? JSON.parse(lines[lines.length - 1]).e : 'none';
  if (!['eof', 'exit'].includes(last)) status = 'hang';
  const header = JSON.stringify({ e: 'scenario', name: sc.name, seed: sc.seed, args: sc.args, keys: sc.keys, note: sc.note || '', status });
  writeFileSync(join(out, `${sc.name}.jsonl.gz`), gzipSync([header, ...lines].join('\n') + '\n', { level: 9 }));
  console.log(`${sc.name.padEnd(28)} ${String(lines.length).padStart(6)} events  ${status}`);
}
console.log(`fixtures in ${relative(port, out)}`);
