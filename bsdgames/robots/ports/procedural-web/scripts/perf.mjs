#!/usr/bin/env node
// Frame-rate check under load: level 4 (40 robots), a long risky wait with
// chains, particles and slow motion, on the real clock.
//   node scripts/perf.mjs            GPU
//   GPU=cpu node scripts/perf.mjs    SwiftShader
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const MODE = process.env.GPU || 'gpu';
const args = {
  gpu: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  cpu: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'],
}[MODE];
const server = await startServer(8990);
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
await page.goto(`http://localhost:8990/?seed=77&a=1${process.env.Q ? `&quality=${process.env.Q}` : ''}`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
await page.waitForTimeout(2500);
const r = await page.evaluate(async () => {
  const R = window.__robots;
  // 40 robots staged to crash in waves while you wait
  const robots = [];
  for (let k = 0; k < 40; k++) {
    const a = (k / 40) * Math.PI * 2, d = 4 + (k % 5) * 2;
    robots.push([Math.max(1, Math.min(22, Math.round(11 + Math.sin(a) * d * 0.9))), Math.max(1, Math.min(59, Math.round(30 + Math.cos(a) * d * 2.2)))]);
  }
  const uniq = [...new Map(robots.map((p) => [p.join(','), p])).values()].filter(([y, x]) => !(y === 11 && x === 30));
  R.arrange({ my: [11, 30], robots: uniq });
  const times = [];
  let last = performance.now();
  let run = true;
  const loop = (t) => { times.push(t - last); last = t; if (run) requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  R.keys('w');
  await new Promise((res) => setTimeout(res, 6000));
  run = false;
  times.shift();
  times.sort((a, b) => a - b);
  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  return { frames: times.length, fps: +(1000 / avg).toFixed(1), p95ms: +times[Math.floor(times.length * 0.95)].toFixed(1), worstMs: +times[times.length - 1].toFixed(1), robots: uniq.length, quality: R.host.quality };
});
console.log(`${MODE}: ${JSON.stringify(r)}`);
await browser.close();
server.close();
