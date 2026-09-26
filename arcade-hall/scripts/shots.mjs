// shots — Playwright screenshots of the hall for review and for media/.
//
//   node scripts/shots.mjs [--out media] [--dist] [--only name,name] [--size 1600x1000]
//
// Starts its own server (dev mode by default, --dist for the built output),
// drives the hall through its routes and saves one PNG per stop:
// entrance, each zone, a playable / coming-soon / bundle / not-planned exhibit,
// the heritage corner, the Directory, the reader, a port launched from the hall,
// plus the fallbacks (phone, CPU-only Lite, no WebGL).

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const OUT = resolve(HALL, opt('--out', 'media'));
const ONLY = opt('--only', '')?.split(',').filter(Boolean);
const [W, H] = opt('--size', '1600x1000').split('x').map(Number);
const PORT = Number(opt('--port', 8097));
const GPU = ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--enable-webgl'];
const CPU = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'];
const NOGL = ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl', '--disable-3d-apis'];

mkdirSync(OUT, { recursive: true });
const server = spawn(process.execPath, [join(HALL, 'scripts', 'serve.mjs'), ...(args.includes('--dist') ? [] : ['--dev']), '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((res) => server.stdout.on('data', (d) => { if (String(d).includes('http://')) res(); }));
const BASE = `http://127.0.0.1:${PORT}/`;

const want = (name) => !ONLY.length || ONLY.some((o) => name.includes(o));
const settle = (page, ms = 2600) => page.waitForTimeout(ms);
async function hallReady(page) {
  await page.waitForFunction(() => (window.__hall?.state().hall || window.__hall?.state().view === 'directory') && getComputedStyle(document.querySelector('#hall-loading')).opacity === '0' || window.__hall?.state().view === 'directory', null, { timeout: 60000 });
  await settle(page, 1800);
}

async function run(label, launchArgs, viewport, fn) {
  const browser = await chromium.launch({ headless: true, args: launchArgs });
  const page = await browser.newPage({ viewport });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  try { await fn(page); }
  finally {
    if (errors.length) console.log(`  [${label}] page errors:\n    ` + errors.slice(0, 8).join('\n    '));
    await browser.close();
  }
}

async function shot(page, name) {
  if (!want(name)) return;
  await page.screenshot({ path: join(OUT, name + '.png') });
  console.log('  ' + name);
}

async function go(page, hash, ms) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await settle(page, ms);
}

console.log(`shots → ${OUT}`);

// ── the hall on a GPU ──
await run('gpu', GPU, { width: W, height: H }, async (page) => {
  await page.goto(BASE + '?quality=high#/hall');
  await hallReady(page);
  await settle(page, 1500);
  await shot(page, '01-entrance');
  const zones = await page.evaluate(() => fetch('data/games.json').then((r) => r.json()).then((m) => m.categories.map((c) => c.id)));
  let n = 2;
  for (const z of zones) {
    await go(page, '#/zone/' + z, 3200);
    await shot(page, `${String(n++).padStart(2, '0')}-zone-${z}`);
  }
  // exhibits in each state (focused, panel closed), then with the panel open
  const focus = async (name) => { await page.evaluate((g) => window.__hall.hall().focusGame(g), name); await settle(page, 3400); };
  await focus('robots'); await shot(page, '13-playable-cabinet-robots');
  await go(page, '#/game/robots/procedural-web', 2600); await shot(page, '14-playable-panel-robots');
  await go(page, '#/zone/adventure-and-rpg', 1200);
  await focus('hack'); await shot(page, '15-coming-soon-cabinet-hack');
  await focus('bcd'); await shot(page, '16-museum-case-bcd');
  await focus('dm'); await shot(page, '17-not-planned-case-dm');
  await go(page, '#/game/dm', 2400); await shot(page, '18-not-planned-panel-dm');
  await go(page, '#/hall', 1500);
  await page.evaluate(() => window.__hall.hall().focusHeritage()); await settle(page, 3600);
  await shot(page, '19-heritage-corner');
  await go(page, '#/heritage', 1200); await shot(page, '20-heritage-story');
  await go(page, '#/play/robots/procedural-web', 6000); await shot(page, '21-port-launched-from-hall');
});

// ── the Directory, the reader, a phone ──
await run('directory', GPU, { width: W, height: H }, async (page) => {
  await page.goto(BASE + '?quality=directory#/directory');
  await hallReady(page);
  await shot(page, '22-directory');
  await go(page, '#/directory?state=playable&style=zero-raster', 1200); await shot(page, '23-directory-filtered');
  await go(page, '#/read/bsdgames/hack/docs/about.md', 2500); await shot(page, '24-reader-about-hack');
});
await run('phone', GPU, { width: 390, height: 844 }, async (page) => {
  await page.goto(BASE + '?quality=low#/hall');
  await hallReady(page);
  await shot(page, '25-phone-hall');
  await go(page, '#/directory', 1500); await shot(page, '26-phone-directory');
  await go(page, '#/game/pom', 1500); await shot(page, '27-phone-panel');
});

// ── fallbacks ──
await run('cpu', CPU, { width: 1280, height: 800 }, async (page) => {
  await page.goto(BASE + '#/');
  await hallReady(page);
  await shot(page, '28-cpu-opens-directory');
  await page.goto(BASE + '?quality=lite#/hall');
  await hallReady(page);
  await settle(page, 4000);
  await shot(page, '29-cpu-lite-hall');
});
await run('nogl', NOGL, { width: 1280, height: 800 }, async (page) => {
  await page.goto(BASE + '#/hall');
  await hallReady(page);
  await shot(page, '30-no-webgl-directory');
});

server.kill();
console.log('done');
