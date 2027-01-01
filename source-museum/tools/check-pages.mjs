// Opens the museum in Chromium and checks every exhibit: the page renders its blocks and its C, and
// the block editor loads the exhibit's project, shows its sprites and runs it (green flag).
// Needs the server running (npm run serve). Screenshots go to media/.
//   node tools/check-pages.mjs [playwright module path]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const pw = require(process.argv[2] ?? 'playwright');
const BASE = 'http://localhost:5310';
const MEDIA = fileURLToPath(new URL('../media/', import.meta.url));
mkdirSync(MEDIA, { recursive: true });
const EXHIBITS = { robots: ['You', 'Robot'], worm: ['Worm', 'Goody'], wump: ['Cave'], hunt: ['Board', 'Gun', 'Bullet'], primes: ['Sieve'], number: ['Reader', 'Board'], morse: ['Key', 'Lamp', 'Tape'], caesar: ['Outer ring', 'Inner ring', 'Badge', 'Printer'], banner: ['Head', 'Printer'], ppt: ['Head', 'Punch'], bcd: ['Puncher'], hangman: ['Dart', 'Picker', 'Board'], fortune: ['Librarian', 'Board'], arithmetic: ['Teacher', 'Board'], factor: ['Divider', 'Board'], pom: ['Sky'], sail: ['Rose', 'Ship', 'Wind'], cribbage: ['Counter', 'Table'], boggle: ['Finder', 'Board'], snake: ['Snake', 'Board'], fish: ['Computer', 'Table'], gomoku: ['Player', 'Board'], tetris: ['Game', 'Screen'], atc: ['Radar', 'Scope'], backgammon: ['Counter', 'Board'], mille: ['Computer', 'Table'], monop: ['Banker', 'Board'], canfield: ['Judge', 'Table'], trek: ['Phasers', 'Scope'], battlestar: ['Parser', 'Screen'] };

const browser = await pw.chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 200)}`); });
let failures = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) failures++; };

await page.goto(`${BASE}/index.html`);
check((await page.locator('a.card').count()) === Object.keys(EXHIBITS).length, `the museum lists ${Object.keys(EXHIBITS).length} exhibits`);

for (const [name, sprites] of Object.entries(EXHIBITS)) {
  errors.length = 0;
  await page.goto(`${BASE}/${name}/index.html`);
  await page.waitForTimeout(1200);
  check((await page.locator('svg.scratchblocks-style-scratch3').count()) > 0 && (await page.locator('pre code').count()) > 0, `${name}: page shows the C and renders the blocks`);
  await page.screenshot({ path: `${MEDIA}${name}-exhibit.png`, fullPage: true });

  await page.goto(`${BASE}/editor/index.html?project=${name}`);
  await page.waitForSelector('.blocklyWorkspace', { timeout: 60000 }).catch(() => {});
  await page.waitForTimeout(5000);
  const names = await page.locator('[class*="sprite-selector-item_sprite-name"]').allInnerTexts().catch(() => []);
  check(sprites.every((s) => names.includes(s)), `${name}: editor loaded the project (sprites: ${names.join(', ') || 'none'})`);
  await page.locator('[class*="green-flag_green-flag"]').first().click().catch(() => {});
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${MEDIA}${name}-editor.png` });
  const serious = errors.filter((e) => !/favicon|translation|analytics|Failed to load resource/i.test(e));
  check(serious.length === 0, `${name}: no page errors${serious.length ? `: ${serious.slice(0, 3).join(' | ')}` : ''}`);
}
await browser.close();
console.log(failures ? `${failures} check(s) failed` : 'all checks passed');
process.exit(failures ? 1 : 0);
