// Pure-logic tests for the hall's browser modules (no DOM needed):
// deep-link routes, Directory filters, and the floor plan's geometry.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parse, href } from '../src/router.js';
import { matches, emptyFilters, filtersToQuery, filtersFromQuery, isReadable, STYLE_FACETS } from '../src/data.js';
import { computeLayout, DIM, footprint, overlaps } from '../src/hall/layout.js';
import { zoneOf, ZONES } from '../src/zones.js';

const M = JSON.parse(readFileSync(new URL('../data/games.json', import.meta.url), 'utf8'));
// The same enrichment loadData() performs, minus fetch.
M.zones = M.categories.map((c) => ({ ...c, ...zoneOf(c.id), games: [] }));
for (const g of M.games) {
  g.zone = M.zones.find((z) => z.id === g.categoryId);
  g.zone.games.push(g);
  g.kind = g.state === 'coming-soon' && g.bundle ? 'bundle' : g.state;
  g.search = [g.name, g.description, g.creditLine, g.year, ...g.ports.map((p) => p.slug)].join(' ').toLowerCase();
}

test('deep links: /#/game/<name> and /#/game/<name>/<port> round-trip', () => {
  assert.deepEqual(parse('#/game/robots'), { name: 'game', game: 'robots', port: null });
  assert.deepEqual(parse('#/game/robots/procedural-web'), { name: 'game', game: 'robots', port: 'procedural-web' });
  for (const r of [
    { name: 'game', game: 'trek', port: 'fancy-web' },
    { name: 'play', game: 'hunt', port: 'fancy-web' },
    { name: 'zone', zone: 'arcade-and-action' },
    { name: 'read', path: 'bsdgames/dm/docs/decisions/dm-001-skip-port.md' },
    { name: 'heritage' },
    { name: 'hall' },
  ]) {
    const back = parse(href(r));
    for (const [k, v] of Object.entries(r)) assert.equal(back[k], v, `${href(r)} → ${k}`);
  }
  assert.equal(parse('').name, 'home');
  assert.equal(parse('#/nonsense/x').name, 'home');
  assert.deepEqual(parse('#/directory?state=playable&cat=board-games'), { name: 'directory', query: 'state=playable&cat=board-games' });
});

test('every game in the manifest has a working deep link', () => {
  for (const g of M.games) {
    assert.equal(parse(href({ name: 'game', game: g.name })).game, g.name);
    for (const p of g.ports) assert.equal(parse(href({ name: 'game', game: g.name, port: p.slug })).port, p.slug);
  }
});

test('directory filters: state, zone, players, port style, search', () => {
  const f = (patch) => M.games.filter((g) => matches(g, { ...emptyFilters(), ...patch })).map((g) => g.name);
  assert.equal(f({}).length, 43);
  assert.equal(f({ kinds: new Set(['playable']) }).length, M.counts.playable);
  assert.equal(f({ kinds: new Set(['not-planned']) }).length, M.counts.notPlanned);
  assert.ok(f({ kinds: new Set(['not-planned']) }).includes('dm'));
  assert.equal(f({ kinds: new Set(['bundle']) }).length, M.counts.bundleProposed);
  assert.equal(f({ cats: new Set(['board-games']) }).length, 5);
  assert.deepEqual(f({ mp: new Set(['network']) }).sort(), ['hunt', 'phantasia', 'sail']);
  assert.ok(f({ styles: new Set(['zero-raster']) }).includes('pom'));
  assert.ok(!f({ styles: new Set(['zero-raster']) }).includes('gomoku'));
  assert.ok(f({ styles: new Set(['procedural-web']) }).every((n) => ['robots', 'trek'].includes(n)));
  assert.deepEqual(f({ q: 'ken arnold' }).sort(), M.games.filter((g) => /Ken Arnold/.test(g.creditLine)).map((g) => g.name).sort());
  assert.deepEqual(f({ q: 'robots pied' }), []); // tokens AND (title not in the reduced search text here)
  assert.ok(STYLE_FACETS.length >= 5);
});

test('filters survive the URL', () => {
  const f = { q: 'moon', kinds: new Set(['playable']), cats: new Set(['fun-fortune-info']), mp: new Set(), styles: new Set(['zero-raster']) };
  const back = filtersFromQuery(filtersToQuery(f));
  assert.equal(back.q, 'moon');
  assert.deepEqual([...back.kinds], ['playable']);
  assert.deepEqual([...back.cats], ['fun-fortune-info']);
  assert.deepEqual([...back.styles], ['zero-raster']);
});

test('the reader only opens docs the build ships', () => {
  assert.ok(isReadable('bsdgames/hack/docs/about.md'));
  assert.ok(isReadable('bsdgames/robots/ports/procedural-web/README.md'));
  assert.ok(isReadable('bsdgames/dm/docs/decisions/dm-001-skip-port.md'));
  assert.ok(isReadable('docs/decisions/007-arcade-hall.md'));
  assert.ok(isReadable('arcade-hall/docs/port-triage.md'));
  assert.ok(!isReadable('bsdgames/hack/docs/spec.md'));
  assert.ok(!isReadable('../secrets.md'));
});

test('every catalog zone has its own colour', () => {
  for (const c of M.categories) assert.ok(ZONES[c.id], `zone ${c.id} has no colour in src/zones.js`);
  const colors = Object.values(ZONES).map((z) => z.color);
  assert.equal(new Set(colors).size, colors.length, 'zone colours must be distinct');
});

test('floor plan: 43 exhibits, inside the room, not overlapping, reachable stops', () => {
  const L = computeLayout(M);
  assert.equal(L.exhibits.length, 43);
  assert.equal(L.bays.length, 11);
  const { room } = L;
  const inside = ([x, , z], pad = 0.3) => x > room.minX + pad && x < room.maxX - pad && z > room.minZ + pad && z < room.maxZ - pad;
  for (const e of L.exhibits) {
    assert.ok(inside(e.pos), `${e.game.name} outside the room`);
    assert.ok(inside(e.stop.pos, 0.2), `${e.game.name} camera stop outside the room`);
    assert.ok(e.stop.pos[1] > 1 && e.stop.pos[1] < room.height - 0.3, `${e.game.name} camera height`);
    // the stop is in front of the exhibit, not behind it
    const toCam = [e.stop.pos[0] - e.pos[0], e.stop.pos[2] - e.pos[2]];
    assert.ok(toCam[0] * e.front[0] + toCam[1] * e.front[2] > 1, `${e.game.name} stop is not in front`);
  }
  for (let i = 0; i < L.exhibits.length; i++) for (let j = i + 1; j < L.exhibits.length; j++) {
    const a = L.exhibits[i].pos, b = L.exhibits[j].pos;
    assert.ok(Math.hypot(a[0] - b[0], a[2] - b[2]) > 1.1, `${L.exhibits[i].game.name} overlaps ${L.exhibits[j].game.name}`);
  }
  for (const b of L.bays) assert.ok(inside(b.stop.pos, 0.2), `zone ${b.zone.id} stop outside`);
  assert.ok(inside(L.entrance.stop.pos, 0.2) && inside(L.heritage.stop.pos, 0.2));
});

test('no exhibit body touches a rack, the landing, the counter or another exhibit (footprints, not centres)', () => {
  const L = computeLayout(M);
  const clear = 0.15; // walking room between bodies
  const grow = (f) => ({ ...f, hx: f.hx + clear / 2, hz: f.hz + clear / 2 });
  for (const e of L.exhibits) {
    const fe = grow(footprint(e));
    for (const r of L.racks) assert.ok(!overlaps(fe, grow(r)), `${e.game.name} (${e.kind}) intersects a rack at x=${r.x.toFixed(2)} z=${r.z.toFixed(2)}`);
    for (const o of L.obstacles ?? []) assert.ok(!overlaps(fe, grow(o)), `${e.game.name} (${e.kind}) intersects the ${o.name}`);
    assert.ok(fe.x - fe.hx > L.room.minX && fe.x + fe.hx < L.room.maxX, `${e.game.name} pokes through a side wall`);
  }
  for (let i = 0; i < L.exhibits.length; i++) for (let j = i + 1; j < L.exhibits.length; j++) {
    assert.ok(!overlaps(grow(footprint(L.exhibits[i])), grow(footprint(L.exhibits[j]))), `${L.exhibits[i].game.name} touches ${L.exhibits[j].game.name}`);
  }
});

test('→ moves right on screen, ← moves left, in every bay', () => {
  const L = computeLayout(M);
  for (const b of L.bays) {
    const row = L.exhibits.filter((e) => e.bay === b);
    if (row.length < 2) continue;
    // camera right vector at the bay stop: forward × up
    const f = [b.stop.look[0] - b.stop.pos[0], b.stop.look[2] - b.stop.pos[2]];
    const right = [-f[1], f[0]]; // (fx, fz) × up(0,1,0) → (-fz, fx) in the xz plane
    for (let k = 1; k < row.length; k++) {
      const d = [row[k].pos[0] - row[k - 1].pos[0], row[k].pos[2] - row[k - 1].pos[2]];
      assert.ok(d[0] * right[0] + d[1] * right[1] > 0.3, `${b.zone.id}: ${row[k - 1].game.name} → ${row[k].game.name} moves left on screen`);
    }
  }
});

test('three exhibit forms follow the three states', () => {
  const L = computeLayout(M);
  for (const e of L.exhibits) {
    if (e.game.state === 'not-planned') assert.equal(e.kind, e.game.categoryId === 'administration' ? 'case' : 'vitrine');
    else if (e.game.kind === 'bundle') assert.equal(e.kind, 'desk');
    else assert.equal(e.kind, 'cabinet');
  }
});
