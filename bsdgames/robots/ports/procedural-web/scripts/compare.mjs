#!/usr/bin/env node
// Comparable screenshots of the sibling port (fancy-web, served READ-ONLY
// from its existing dist/ build) and of this port -> media/compare/.
//   node scripts/compare.mjs
// fancy-web has no scripting hook, so it is driven with keys like a player:
// start, a few moves (mid-chase), its animated safe wait (collisions), then
// random steps until a robot gets it (it lets you walk into robots).
import { chromium } from 'playwright';
import { mkdirSync, copyFileSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startServer } from './serve.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..', 'media', 'compare');
mkdirSync(out, { recursive: true });
const fancyDist = resolve(here, '..', '..', 'fancy-web', 'dist');
if (!existsSync(join(fancyDist, 'index.html'))) { console.error('fancy-web dist/ not found (build it there first; this script never writes to it)'); process.exit(1); }

const server = await startServer(8870, fancyDist);
const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
page.on('pageerror', (e) => console.log('[fancy-web pageerror]', e.message));
await page.goto('http://localhost:8870/');
await page.waitForTimeout(4000);
await page.screenshot({ path: join(out, 'fancy-web-1-start.png') });
// its w is a safe wait: robots advance turn by turn and crash, you cannot die
await page.keyboard.press('Equal'); await page.keyboard.press('Equal'); await page.keyboard.press('Equal');
await page.waitForTimeout(600);
await page.keyboard.press('w');
await page.waitForTimeout(900);
await page.screenshot({ path: join(out, 'fancy-web-3-collision.png') });
await page.waitForTimeout(5000);
await page.screenshot({ path: join(out, 'fancy-web-2-midchase.png') });
const dead = async () => /AARR/i.test(await page.evaluate(() => document.body.innerText));
let steps = 0;
while (!(await dead()) && steps < 400) {
  await page.keyboard.press('hjklyubn'[Math.floor(Math.random() * 8)]);
  await page.waitForTimeout(260);
  steps++;
}
await page.waitForTimeout(1200);
await page.screenshot({ path: join(out, 'fancy-web-4-death.png') });
console.log(`fancy-web: death after ${steps} random steps (${(await dead()) ? 'reached' : 'NOT reached'})`);
await browser.close();
server.close();

// this port: the same four moments from the README set
const media = join(here, '..', 'media');
for (const [src, dst] of [['01-start', '1-start'], ['05-crowded', '2-midchase'], ['03-chain', '3-collision'], ['06-death-proof', '4-death']]) {
  copyFileSync(join(media, `${src}.png`), join(out, `procedural-web-${dst}.png`));
}
console.log(`pairs written to ${out}`);
