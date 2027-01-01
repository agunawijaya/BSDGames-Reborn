#!/usr/bin/env node
// Drive the page with Playwright and screenshot scripted moments.
//   node scripts/snap.mjs <out-dir> <scene|file=scene> [...]
// Scenes live in scripts/scenes.mjs. The page runs with ?manual=1: the
// animation clock only moves when a scene steps it, so a mid-crash frame is
// the same every time.
// Env: W, H (viewport), GPU=gpu|cpu|nogl, VERBOSE=1.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { startServer } from './serve.mjs';
import { SCENES } from './scenes.mjs';

const [outDir, ...names] = process.argv.slice(2);
if (!outDir || !names.length) {
  console.error(`usage: node scripts/snap.mjs <out-dir> <scene...>\nscenes: ${Object.keys(SCENES).join(' ')}`);
  process.exit(1);
}
mkdirSync(outDir, { recursive: true });
const port = 8600 + Math.floor(Math.random() * 150);
const server = await startServer(port);
const gpuArgs = {
  gpu: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  cpu: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'],
  nogl: ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl', '--disable-webgl2'],
}[process.env.GPU || 'gpu'];
const browser = await chromium.launch({ args: gpuArgs });
const W = +(process.env.W || 1600);
const H = +(process.env.H || 900);
let failures = 0;
for (const arg of names) {
  const [name, sceneName = arg] = arg.includes('=') ? arg.split('=') : [arg];
  const scene = SCENES[sceneName];
  if (!scene) { console.error(`unknown scene ${sceneName}`); failures++; continue; }
  const page = await browser.newPage({ viewport: { width: scene.w || W, height: scene.h || H } });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); if (process.env.VERBOSE) console.log(`[${m.type()}]`, m.text()); });
  page.on('pageerror', (e) => errors.push(e.message));
  const url = `http://localhost:${port}/?manual=1&${scene.query || ''}`;
  await page.goto(url);
  await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  const t0 = Date.now();
  const info = await scene.run(page);
  await page.screenshot({ path: join(outDir, `${name}.png`) });
  console.log(`${name}.png  ${Date.now() - t0} ms ${info ? JSON.stringify(info) : ''}${errors.length ? '  ERRORS: ' + errors.join(' | ') : ''}`);
  if (errors.length) failures++;
  await page.close();
}
await browser.close();
server.close();
process.exit(failures ? 1 : 0);
