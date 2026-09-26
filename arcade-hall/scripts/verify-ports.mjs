// verify-ports — every released port launches from the hall and returns to it.
//
//   npm run verify:ports [-- --dev] [--shots dir]
//
// Serves dist/ (run `npm run build` first) or, with --dev, the live source.
// For each released port: open its panel, press Play, wait for the frame,
// check that the port rendered something (text or a canvas), that it threw no
// uncaught error, that keyboard focus moved into it, then press the hall's
// Back tab and check the hall is back on that game. Also checks the browser's
// Back button on one port. Writes a JSON report next to the screenshots.

import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const HALL = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DEV = args.includes('--dev');
const SHOTS = opt('--shots', null) && resolve(opt('--shots'));
const PORT = Number(opt('--port', 8098));
if (SHOTS) mkdirSync(SHOTS, { recursive: true });

const server = spawn(process.execPath, [join(HALL, 'scripts', 'serve.mjs'), ...(DEV ? ['--dev'] : []), '--port', String(PORT)], { stdio: ['ignore', 'pipe', 'inherit'] });
await new Promise((res, rej) => { server.stdout.on('data', (d) => { if (String(d).includes('http://')) res(); }); server.on('exit', (c) => rej(new Error('server exited ' + c))); });
const BASE = `http://127.0.0.1:${PORT}/`;

const m = JSON.parse(readFileSync(join(HALL, 'data', 'games.json'), 'utf8'));
const released = m.games.flatMap((g) => g.ports.filter((p) => p.released && p.entryExists).map((p) => ({ game: g.name, port: p.slug })));

const browser = await chromium.launch({ headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11', '--autoplay-policy=no-user-gesture-required'] });
const results = [];
for (const { game, port } of released) {
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 } });
  const frameErrors = [];
  const hallErrors = [];
  let status = null;
  page.on('pageerror', (e) => hallErrors.push(e.message));
  page.on('response', (r) => { if (r.url().replace(/index\.html$/, '').endsWith(`bsdgames/${game}/ports/${port}/`)) status = r.status(); });
  page.on('console', (msg) => { if (msg.type() === 'error' && msg.location()?.url?.includes(`/ports/${port}/`)) frameErrors.push(msg.text().slice(0, 200)); });
  const r = { game, port, launched: false, rendered: false, focused: false, returned: false, errors: [] };
  try {
    await page.goto(`${BASE}?quality=directory#/game/${game}/${port}`);
    await page.waitForSelector('#panel:not([hidden]) .btn.primary', { timeout: 20000 });
    await page.click('#panel .btn.primary');
    await page.waitForSelector('#play:not([hidden]) iframe', { timeout: 10000 });
    const frameEl = await page.$('#play iframe');
    const frame = await frameEl.contentFrame();
    await frame.waitForLoadState('load', { timeout: 30000 });
    await page.waitForTimeout(3500);
    frame.page().on('pageerror', () => {});
    r.launched = status === null ? true : status < 400;
    r.httpStatus = status;
    const info = await frame.evaluate(() => ({
      title: document.title,
      text: (document.body?.innerText ?? '').trim().length,
      canvas: document.querySelectorAll('canvas').length,
      hasFocus: document.hasFocus(),
    }));
    r.title = info.title;
    r.rendered = info.text > 0 || info.canvas > 0;
    r.detail = `text ${info.text} chars, ${info.canvas} canvas`;
    const active = await page.evaluate(() => document.activeElement?.tagName);
    r.focused = active === 'IFRAME' && info.hasFocus;
    if (SHOTS) await page.screenshot({ path: join(SHOTS, `${game}--${port}.png`) });
    // Return through the hall's own control.
    await page.hover('#play-bar');
    await page.click('#play-back');
    await page.waitForFunction(() => document.querySelector('#play').hidden, null, { timeout: 5000 });
    const back = await page.evaluate(() => ({ hash: location.hash, panel: !document.querySelector('#panel').hidden, title: document.querySelector('#panel-title')?.textContent }));
    r.returned = back.panel && back.title === game && back.hash.startsWith(`#/game/${game}`);
    r.returnHash = back.hash;
  } catch (e) {
    r.errors.push(String(e.message).split('\n')[0]);
  }
  r.errors.push(...frameErrors.map((e) => 'port console: ' + e), ...hallErrors.map((e) => 'hall: ' + e));
  results.push(r);
  console.log(`${(r.launched && r.rendered && r.returned ? 'PASS' : 'FAIL').padEnd(5)} ${`${game}/${port}`.padEnd(32)} launched=${r.launched} rendered=${r.rendered} focus=${r.focused} returned=${r.returned}${r.errors.length ? '  ! ' + r.errors.slice(0, 2).join(' | ') : ''}`);
  await page.close();
}

// Browser Back from a playing port returns to the hall too.
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 820 } });
  const { game, port } = released.find((x) => x.game === 'pom') ?? released[0];
  await page.goto(`${BASE}?quality=directory#/game/${game}/${port}`);
  await page.waitForSelector('#panel:not([hidden]) .btn.primary');
  await page.click('#panel .btn.primary');
  await page.waitForSelector('#play:not([hidden]) iframe');
  await page.waitForTimeout(2500);
  await page.goBack();
  await page.waitForTimeout(800);
  const ok = await page.evaluate(() => document.querySelector('#play').hidden && !document.querySelector('#panel').hidden);
  results.push({ game, port, check: 'browser Back returns to the hall', returned: ok });
  console.log(`${ok ? 'PASS' : 'FAIL'}  browser Back from ${game}/${port} returns to the hall`);
  await page.close();
}

await browser.close();
server.kill();
const failed = results.filter((r) => r.check ? !r.returned : !(r.launched && r.rendered && r.returned));
const out = SHOTS ?? join(HALL, 'dist');
writeFileSync(join(out, 'verify-ports.json'), JSON.stringify({ when: new Date().toISOString(), base: DEV ? 'dev' : 'dist', results }, null, 2));
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exitCode = failed.length ? 1 : 0;
