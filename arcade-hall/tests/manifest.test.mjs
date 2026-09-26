// Manifest integrity. The two checks the owner asked for are the first two:
//  1. every port that docs/progress.md marks Released has an entry point on disk;
//  2. every port folder on disk is in the manifest.
// Both are computed here independently of the generator's own diagnostics,
// so a bug in the generator cannot hide a real gap.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { buildManifest, serialize, parseProgress, parseCatalog, parseTriage, REPO, MANIFEST_PATH } from '../scripts/build-manifest.mjs';

const read = (p) => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const dirs = (p) => (existsSync(p) ? readdirSync(p).filter((n) => statSync(join(p, n)).isDirectory()) : []);
const manifest = buildManifest();

test('progress.md: every Released port has an entry point that exists', () => {
  const { ports } = parseProgress(read(join(REPO, 'docs', 'progress.md')));
  const released = ports.filter((p) => ['released', 'complete'].includes(p.status.key));
  assert.ok(released.length > 0, 'progress.md lists no released ports — parser broken?');
  const missing = released.filter((p) => !existsSync(join(REPO, 'bsdgames', p.game, 'ports', p.slug, 'index.html')));
  assert.deepEqual(missing.map((p) => `${p.game}/${p.slug}`), [], 'released ports without bsdgames/<game>/ports/<port>/index.html');
  // …and the manifest agrees: each of them is launchable from the hall.
  for (const p of released) {
    const g = manifest.games.find((x) => x.name === p.game);
    const mp = g?.ports.find((x) => x.slug === p.slug);
    assert.ok(mp, `manifest lacks ${p.game}/${p.slug}`);
    assert.equal(mp.released, true, `${p.game}/${p.slug} not marked released in manifest`);
    assert.equal(mp.entryExists, true, `${p.game}/${p.slug} entry not found by the manifest`);
    assert.equal(g.state, 'playable', `${p.game} has a released port but is not playable in the hall`);
  }
});

test('no port folder on disk is missing from the manifest', () => {
  const onDisk = [];
  for (const g of dirs(join(REPO, 'bsdgames'))) for (const p of dirs(join(REPO, 'bsdgames', g, 'ports'))) onDisk.push(`${g}/${p}`);
  const inManifest = new Set(manifest.games.flatMap((g) => g.ports.map((p) => `${g.name}/${p.slug}`)));
  const missed = onDisk.filter((k) => !inManifest.has(k));
  assert.deepEqual(missed, [], 'port folders the manifest missed');
  assert.equal(manifest.counts.ports, onDisk.length);
});

test('data/games.json is up to date with the repository (run: npm run manifest)', () => {
  assert.ok(existsSync(MANIFEST_PATH), 'data/games.json missing');
  assert.equal(read(MANIFEST_PATH), serialize(manifest));
});

test('the generator reports no errors', () => {
  const errors = manifest.diagnostics.filter((d) => d.level === 'error');
  assert.deepEqual(errors, []);
});

test('all 43 programs, each in exactly one of the 11 catalog categories', () => {
  const catalog = parseCatalog(read(join(REPO, 'docs', 'catalog.md')));
  assert.equal(manifest.games.length, 43);
  assert.equal(manifest.counts.total, 43);
  assert.equal(manifest.categories.length, 11);
  const names = manifest.games.map((g) => g.name);
  assert.equal(new Set(names).size, 43, 'duplicate program names');
  assert.deepEqual([...names].sort(), dirs(join(REPO, 'bsdgames')).sort(), 'manifest programs ≠ bsdgames/ folders');
  for (const c of catalog.categories) assert.equal(c.programs.length, c.expected, `${c.shortName}: catalog table vs Summary count`);
  for (const g of manifest.games) assert.ok(manifest.categories.some((c) => c.id === g.categoryId && c.programs.includes(g.name)), `${g.name} category`);
});

test('states: counts add up and follow the rules', () => {
  const c = manifest.counts;
  assert.equal(c.playable + c.comingSoon + c.notPlanned, c.total);
  for (const g of manifest.games) {
    const released = g.ports.some((p) => p.released && p.entryExists);
    if (released) assert.equal(g.state, 'playable', g.name);
    if (g.state === 'playable') assert.ok(g.defaultPort && g.ports.some((p) => p.slug === g.defaultPort && p.released), `${g.name} default port`);
    if (g.state === 'not-planned') assert.ok(g.notPlanned?.reason && g.notPlanned?.link, `${g.name} not-planned needs a reason and a link`);
    if (g.bundle) assert.equal(g.state, 'coming-soon', `${g.name} bundle is a coming-soon variant`);
  }
  const dm = manifest.games.find((g) => g.name === 'dm');
  assert.equal(dm.state, 'not-planned');
  assert.equal(dm.notPlanned.confirmed, true, 'dm is confirmed by ADR dm-001');
  assert.match(dm.notPlanned.link, /dm-001-skip-port\.md$/);
});

test('triage table covers all 43 programs with valid outcomes', () => {
  const t = parseTriage(read(join(REPO, 'arcade-hall', 'docs', 'port-triage.md')));
  assert.equal(t.size, 43);
  for (const g of manifest.games) {
    const row = t.get(g.name);
    assert.ok(row, `triage row for ${g.name}`);
    assert.ok(['PORTED', 'PORT', 'BUNDLE', 'NOT PLANNED'].includes(row.outcome), `${g.name}: outcome "${row.outcome}"`);
    assert.equal(row.category, g.category, `${g.name}: triage category vs catalog`);
    assert.ok(row.reason.length > 10, `${g.name}: triage reason`);
  }
});

test('every path in the manifest resolves on disk', () => {
  const paths = [];
  for (const g of manifest.games) {
    paths.push(...Object.values(g.docs).filter(Boolean));
    for (const c of g.captures) paths.push(c.txt, ...(c.png ? [c.png] : []));
    for (const p of g.ports) paths.push(p.path, ...(p.entry ? [p.entry] : []), ...(p.readme ? [p.readme] : []), ...p.screenshots);
    if (g.notPlanned?.link) paths.push(g.notPlanned.link);
  }
  const missing = paths.filter((p) => !existsSync(join(REPO, p)));
  assert.deepEqual(missing, []);
});

test('credits: every program has a year, and a credit line', () => {
  for (const g of manifest.games) {
    assert.ok(Number.isInteger(g.year) && g.year >= 1950 && g.year <= 2030, `${g.name}: year ${g.year}`);
    assert.ok(g.creditLine && g.creditLine.length > 2, `${g.name}: credit line`);
  }
});

test('ports carry the fields the hall needs', () => {
  for (const g of manifest.games) for (const p of g.ports) {
    for (const k of ['slug', 'status', 'owner', 'techSummary', 'entry', 'needsBuild', 'screenshots', 'path']) assert.ok(k in p, `${g.name}/${p.slug}.${k}`);
    assert.match(p.path, /^bsdgames\/[a-z]+\/ports\/[a-z0-9-]+\/$/);
    if (p.needsBuild) assert.equal(p.buildTool, 'vite');
  }
});
