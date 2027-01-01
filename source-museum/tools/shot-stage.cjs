// One screenshot of an exhibit's stage in the real block editor, after pressing some keys, so the art can
// be judged in context. Needs the museum server (npm run serve) and a Playwright install.
//   node tools/shot-stage.cjs <playwright dir> <exhibit> [key or wait:ms] ...
//   e.g. node tools/shot-stage.cjs ../bsdgames/sail/ports/fancy-web/node_modules/playwright number r wait:500
const [pwDir, name, ...steps] = process.argv.slice(2);
const pw = require(pwDir);
(async () => {
  const browser = await pw.chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:5310/editor/index.html?project=${name}`);
  await page.waitForSelector('canvas', { timeout: 30000 });
  await page.waitForTimeout(4000);
  await page.click('img[class*="green-flag"]');
  await page.waitForTimeout(2000);
  const stage = page.locator('canvas').first();
  await stage.click({ position: { x: 5, y: 5 } });
  for (const s of steps) {
    if (s.startsWith('wait:')) await page.waitForTimeout(Number(s.slice(5)));
    else if (s.startsWith('type:')) { await page.keyboard.type(s.slice(5)); await page.keyboard.press('Enter'); await page.waitForTimeout(800); }
    else { await page.keyboard.press(s); await page.waitForTimeout(600); }
  }
  await stage.screenshot({ path: `media/${name}-stage.png` });
  console.log(`media/${name}-stage.png${errors.length ? ` (page errors: ${errors.slice(0, 2).join(' | ')})` : ''}`);
  await browser.close();
})();
