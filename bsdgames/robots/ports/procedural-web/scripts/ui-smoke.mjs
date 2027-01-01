#!/usr/bin/env node
// Browser smoke test on the real clock: the flows a player uses.
//   node scripts/ui-smoke.mjs            GPU (default)
//   GPU=cpu node scripts/ui-smoke.mjs    SwiftShader (no GPU)
//   GPU=nogl node scripts/ui-smoke.mjs   WebGL disabled (classic view only)
import { chromium } from 'playwright';
import { startServer } from './serve.mjs';

const MODE = process.env.GPU || 'gpu';
const args = {
  gpu: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'],
  cpu: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--disable-gpu'],
  nogl: ['--disable-gpu', '--disable-software-rasterizer', '--disable-webgl', '--disable-webgl2'],
}[MODE];
const port = 8900 + Math.floor(Math.random() * 90);
const server = await startServer(port);
const browser = await chromium.launch({ args });
const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(e.message));
const results = [];
const check = async (name, fn) => {
  try { await fn(); results.push([true, name]); } catch (e) { results.push([false, `${name}: ${e.message.split('\n')[0]}`]); }
};
const ok = (c, msg) => { if (!c) throw new Error(msg || 'assertion failed'); };
const g = () => page.evaluate(() => { const s = window.__robots.host.game; return { turn: s.turn, score: s.score, level: s.level, phase: s.phase, my: s.my, n: s.numRobots, view: document.body.className }; });
const idle = () => page.waitForFunction(() => !window.__robots.host.pumping && !(window.__robots.host.stage && window.__robots.host.stage.animating), null, { timeout: 20000 });

const t0 = Date.now();
await page.goto(`http://localhost:${port}/?seed=1984`);
await page.waitForFunction(() => window.__ready === true, null, { timeout: 180000 });
const loadMs = Date.now() - t0;
const webgl = await page.evaluate(() => window.__robots.host.webgl);

await check('boots with 10 robots on level 1', async () => { const s = await g(); ok(s.n === 10 && s.level === 1, JSON.stringify(s)); });
if (webgl) await page.waitForTimeout(2200); // the opening drop-in

await check('vi key moves and robots answer', async () => {
  await page.evaluate(() => window.__robots.arrange({ my: [11, 30], robots: [[2, 2], [20, 55]] }));
  await page.keyboard.press('l');
  await idle();
  const s = await g();
  ok(s.my.x === 31 && s.turn === 1, JSON.stringify(s));
});
await check('arrow keys and numpad move (numpad digits do not count)', async () => {
  await page.keyboard.press('ArrowLeft');
  await idle();
  await page.keyboard.press('Numpad8');
  await idle();
  const s = await g();
  ok(s.my.x === 30 && s.my.y === 10, JSON.stringify(s));
});
await check('a count repeats: 3j', async () => {
  await page.keyboard.type('3j');
  await idle();
  ok((await g()).my.y === 13);
});
if (webgl) {
  await check('click a square next to you to move there', async () => {
    const at = await page.evaluate(() => window.__robots.host.stage.worldToScreen(13, 31, 0.5));
    await page.mouse.click(at.x, at.y);
    await idle();
    const s = await g();
    ok(s.my.y === 13 && s.my.x === 31, JSON.stringify(s));
  });
}
await check('refused move beeps and shows why', async () => {
  await page.evaluate(() => window.__robots.arrange({ my: [11, 30], robots: [[11, 32]] }));
  await page.keyboard.press('l');
  await page.waitForTimeout(150);
  const toast = await page.textContent('#toast');
  ok(/covered|robot/i.test(toast), toast);
  ok((await g()).my.x === 30);
});
await check('w is safe by default: refused next to a robot, stops before one arrives', async () => {
  await page.evaluate(() => window.__robots.arrange({ my: [11, 30], robots: [[11, 29], [2, 2]] }));
  await page.keyboard.press('w');
  await page.waitForTimeout(200);
  ok((await g()).phase === 'play' && /Not safe to wait/.test(await page.textContent('#toast')), 'not refused');
  await page.evaluate(() => window.__robots.arrange({ my: [11, 30], robots: [[11, 25], [2, 2]] }));
  await page.keyboard.press('w');
  await page.waitForFunction(() => !window.__robots.host.game.waiting && !window.__robots.host.pumping, null, { timeout: 15000 });
  await idle();
  const s = await g();
  ok(s.phase === 'play', JSON.stringify(s));
});
await check('help panel opens with ? and closes with Escape', async () => {
  await page.keyboard.press('?');
  await page.waitForSelector('section.panel[aria-label=help]:not([hidden])', { timeout: 3000 });
  await page.keyboard.press('Escape');
  ok(await page.$eval('section.panel[aria-label=help]', (e) => e.hidden));
});
await check('hint panel (backtick) gives advice', async () => {
  await page.keyboard.press('`');
  await page.waitForSelector('section.panel[aria-label=hints]:not([hidden]) .advice', { timeout: 3000 });
  const txt = await page.textContent('section.panel[aria-label=hints] .advice');
  ok(txt.length > 8, txt);
  await page.keyboard.press('`');
});
await check('override flag shows OVERRIDE ACTIVE and marks the game cheated', async () => {
  await page.keyboard.press('\\');
  await page.waitForSelector('section.panel[aria-label=override]:not([hidden])');
  await page.check('[data-c=freezeRobots]');
  ok(await page.isVisible('#badge'));
  ok(await page.evaluate(() => window.__robots.host.game.cheated));
  await page.uncheck('[data-c=freezeRobots]');
  ok(!(await page.isVisible('#badge')));
  await page.keyboard.press('Escape');
});
await check('v cycles modern / classic / split; classic is the original screen', async () => {
  await page.keyboard.press('v');
  const term = await page.textContent('#term');
  ok(term.includes('Directions:') && term.includes('Score:') && term.includes('@'), term.slice(0, 80));
  if (webgl) {
    ok((await g()).view.includes('view-classic'));
    await page.keyboard.press('v');
    ok((await g()).view.includes('view-split'));
    await page.keyboard.press('v');
    ok((await g()).view.includes('view-modern'));
  }
});
await check('a wait that clears the level pays the bonus and deals level 2', async () => {
  // the rest dies on purpose with the original risky w
  await page.evaluate(() => { window.__robots.startGame({ seed: 5, safeWait: false }); });
  await page.waitForTimeout(webgl ? 2200 : 200);
  await page.evaluate(() => window.__robots.arrange({ my: [10, 30], robots: [[9, 20], [11, 20], [6, 24], [14, 24]] }));
  await page.keyboard.press('w');
  await page.waitForFunction(() => window.__robots.host.game.level === 2, null, { timeout: 15000 });
  await idle();
  const s = await g();
  ok(s.score === 44 && s.n === 20, JSON.stringify(s));
});
await check('death: the proof, the epitaph, the score saved, "Another game?"', async () => {
  await page.evaluate(() => window.__robots.arrange({ my: [10, 30], robots: [[10, 28]] }));
  await page.keyboard.press('w');
  await page.waitForSelector('section.panel[aria-label=gameover]:not([hidden])', { timeout: 20000 });
  const term = await page.evaluate(() => window.__robots.host.game.scr && String.fromCharCode(...window.__robots.host.game.scr.buf));
  ok(term.includes('AARRrrgghhhh....'));
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('robots.pied-type.scores.v1') || '[]'));
  ok(saved.length >= 1 && saved[0].score === 44 && saved[0].replay, JSON.stringify(saved).slice(0, 120));
});
await check('the replay viewer rebuilds the game and plays', async () => {
  await page.click('#watch');
  await page.waitForSelector('section.panel[aria-label=replay]:not([hidden])');
  await page.click('#rp-play');
  await page.waitForTimeout(1500);
  const at = await page.textContent('#rp-at');
  ok(/turn \d+/.test(at), at);
  await page.click('section.panel[aria-label=replay] [data-close]');
  await page.waitForTimeout(300);
  ok(!(await page.evaluate(() => window.__robots.host.replaying)));
});
const proofUp = () => page.evaluate(() => !!(window.__robots.host.stage && window.__robots.host.stage.press.sheet.visible));
const die = async () => {
  await page.evaluate(() => window.__robots.arrange({ my: [10, 30], robots: [[10, 29]] }));
  await page.keyboard.press('w');
  await page.waitForSelector('section.panel[aria-label=gameover]:not([hidden])', { timeout: 20000 });
};
await check('y starts another game and the proof goes away', async () => {
  await die();
  await page.keyboard.press('y');
  await page.waitForTimeout(300);
  const s = await g();
  ok(s.phase === 'play' && s.level === 1 && s.score === 0, JSON.stringify(s));
  ok(!(await proofUp()), 'the Death Proof is still on screen');
});
await check('closing the game-over strip (x) takes the proof off the forme', async () => {
  await page.waitForTimeout(webgl ? 2300 : 200);
  await die();
  await page.click('section.panel[aria-label=gameover] [data-close]');
  await page.waitForTimeout(200);
  ok(await page.$eval('section.panel[aria-label=gameover]', (e) => e.hidden), 'strip still open');
  ok(!(await proofUp()), 'the Death Proof is still on screen');
});
await check('New -> Start after a death: a clean new game', async () => {
  await page.keyboard.press('y');
  await page.waitForTimeout(webgl ? 2300 : 200);
  await die();
  await page.click('#b-new');
  await page.waitForSelector('section.panel[aria-label=setup]:not([hidden])');
  ok(await page.$eval('section.panel[aria-label=gameover]', (e) => e.hidden), 'game-over strip left open under Setup');
  await page.click('#go');
  await page.waitForTimeout(400);
  ok((await g()).phase === 'play');
  ok(!(await proofUp()), 'the Death Proof is still on screen');
});
await check('real time (-r): robots step after 3 s without a key', async () => {
  await page.evaluate(() => { window.__robots.startGame({ seed: 3, realTime: true }); });
  await page.waitForTimeout(webgl ? 2300 : 300);
  await page.evaluate(() => window.__robots.arrange({ my: [11, 30], robots: [[2, 2]] }));
  await page.keyboard.press('.');
  await idle();
  const before = (await g()).turn;
  await page.waitForTimeout(3700);
  ok((await g()).turn > before, 'no tick');
});
await check('auto-bot plays by itself', async () => {
  await page.evaluate(() => { window.__robots.startGame({ seed: 4, autoBot: true }); });
  await page.waitForTimeout(4000);
  ok((await g()).turn > 3);
});

const pass = results.filter((r) => r[0]).length;
for (const [p, n] of results) console.log(`${p ? 'ok  ' : 'FAIL'} ${n}`);
console.log(`\n${MODE}: ${pass}/${results.length} passed · load ${loadMs} ms · webgl ${webgl} · quality ${await page.evaluate(() => window.__robots.host.quality || 'text')}`);
if (errors.length) console.log('console errors:\n  ' + [...new Set(errors)].join('\n  '));
await browser.close();
server.close();
process.exit(pass === results.length && !errors.length ? 0 : 1);
