// Checks the hall's "Open the code lab" links against a running hall server (npm run serve):
// every program with a source museum exhibit shows the section and its link opens the exhibit;
// the others show no section; and one exhibit's block editor loads from inside the hall.
//   node scripts/check-museum-links.cjs <playwright module path> [base url]
const pw = require(process.argv[2] || 'playwright');
const BASE = process.argv[3] || 'http://127.0.0.1:8080';
const M = require('../dist/data/games.json');

(async () => {
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1400, height: 900 } });
  let failures = 0;
  const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failures++; };

  let shown = 0, hidden = 0, wrong = [];
  for (const g of M.games) {
    await page.goto(`${BASE}/#/directory`);
    await page.goto(`${BASE}/#/game/${g.name}`);
    await page.waitForSelector('#panel-title', { timeout: 15000 });
    const link = page.locator('a', { hasText: 'Open the code lab' });
    const n = await link.count();
    if (g.museum ? n === 1 : n === 0) (g.museum ? shown++ : hidden++); else wrong.push(g.name);
  }
  check(wrong.length === 0, `${shown} panels show "Open the code lab", ${hidden} show nothing${wrong.length ? ' (wrong: ' + wrong.join(', ') + ')' : ''}`);

  // follow one link all the way into the block editor
  await page.goto(`${BASE}/#/game/atc`);
  await page.locator('a', { hasText: 'Open the code lab' }).click();
  await page.waitForLoadState('load');
  check(/source-museum\/atc\/index\.html$/.test(page.url()) && (await page.locator('h1').innerText()).includes('three dimensions'), `the atc link opens the exhibit (${page.url().replace(BASE, '')})`);
  await page.locator('a', { hasText: 'Open in the block editor' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[class*="sprite-selector-item_sprite-name"]').length >= 2, null, { timeout: 60000 }).catch(() => {});
  const sprites = await page.$$eval('[class*="sprite-selector-item_sprite-name"]', (els) => els.map((e) => e.textContent));
  check(sprites.includes('Radar') && sprites.includes('Scope'), `the block editor loads atc inside the hall (sprites: ${sprites.join(', ')})`);
  await browser.close();
  console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
  process.exit(failures ? 1 : 0);
})();
