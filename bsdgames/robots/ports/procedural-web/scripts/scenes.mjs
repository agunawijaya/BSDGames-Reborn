// Scripted moments for screenshots (scripts/snap.mjs, scripts/shots.mjs).
// Each scene runs in the page with the manual clock; positions are staged
// with __robots.arrange() when a real game would take too long to reach
// them, and are always legal positions of the original rules.

const settle = async (page, ms = 1200) => page.evaluate((m) => { for (let t = 0; t < m; t += 16) window.__robots.step(16); }, ms);

// A staged chain: pairs converge from four sides and meet two to four
// squares from you on the same turn, while two more walk into scrap.
// Every pair (12-a, 30-b) / (12+a, 30-b) with b - a >= 2 crashes at
// (12, 30-b+a) on turn a — a legal position of the original rules.
function chain() {
  const robots = [];
  const a = 3;
  for (const b of [5, 6, 7]) {
    robots.push([12 - a, 30 - b], [12 + a, 30 - b]); // left
    robots.push([12 - a, 30 + b], [12 + a, 30 + b]); // right
    robots.push([12 - b, 30 - a], [12 - b, 30 + a]); // top
    robots.push([12 + b, 30 - a], [12 + b, 30 + a]); // bottom
  }
  robots.push([5, 37], [19, 23], [3, 8], [21, 52]);
  return { my: [12, 30], robots, heaps: [[8, 34, 2], [16, 26, 2]] };
}
const CHAIN = chain();

// Step the manual clock while the page's own async game loop runs.
const run = async (page, ms, chunk = 32) => {
  for (let t = 0; t < ms; t += chunk) {
    await page.evaluate((c) => window.__robots.step(c), chunk);
    await page.waitForTimeout(4);
  }
};

const BAIT = { my: [12, 30], robots: [[8, 28], [8, 32], [15, 22], [16, 40], [5, 12], [19, 50], [3, 45], [20, 8]], heaps: [[11, 36, 2]] };

export const SCENES = {
  hints: {
    query: 'seed=5',
    run: async (page) => {
      await page.evaluate((c) => window.__robots.arrange(c), BAIT);
      await page.evaluate(() => window.__robots.ui('hints'));
      await settle(page, 600);
    },
  },
  override: {
    query: 'seed=31',
    run: async (page) => {
      await settle(page, 300);
      await page.evaluate(() => window.__robots.ui('override'));
      await page.check('[data-c=invulnerable]');
      await page.fill('#reveal', '3');
      await page.dispatchEvent('#reveal', 'change');
      await settle(page, 600);
    },
  },
  colorblind: {
    query: 'seed=5&palette=colorblind',
    run: async (page) => { await page.evaluate((c) => window.__robots.arrange(c), CHAIN); await settle(page, 600); },
  },
  contrast: {
    query: 'seed=5&contrast=1',
    run: async (page) => { await page.evaluate((c) => window.__robots.arrange(c), CHAIN); await settle(page, 600); },
  },
  hunter: {
    query: 'seed=14&ai=hunter',
    run: async (page) => {
      await page.evaluate(() => window.__robots.arrange({ my: [12, 34], robots: [[12, 24], [5, 40], [18, 45], [4, 18], [20, 12], [9, 52], [16, 29]], elite: 0 }));
      await settle(page, 700);
    },
  },
  replay: {
    query: 'seed=21',
    run: async (page) => {
      await page.evaluate(() => {
        const R = window.__robots;
        const g = R.host.game;
        const { advance } = { advance: null };
        R.host.queue.push(...'lllkkkjjjhhh..'.split('').map((c) => c.charCodeAt(0)));
        return R.pump;
      });
      await run(page, 5000);
      await page.evaluate(() => {
        const R = window.__robots;
        const rep = R.makeReplay(R.host.game);
        R.host.replaying = true;
        R.host.panels.replayViewer(R.runReplay(rep), rep);
      });
      await page.evaluate(() => { document.querySelector('#rp-scrub').value = 9; document.querySelector('#rp-scrub').dispatchEvent(new Event('input')); });
      await settle(page, 400);
    },
  },
  death: {
    query: 'seed=9&w=risky',
    run: async (page) => {
      await page.evaluate(() => window.__robots.arrange({ my: [12, 30], robots: [[12, 27], [10, 33], [4, 12], [18, 50], [20, 8], [3, 40]], heaps: [[14, 26, 2], [7, 44, 3]] }));
      await settle(page, 400);
      await page.evaluate(() => { window.__robots.keys('w'); });
      await run(page, Number(page.deathMs || 3400));
    },
  },
  deathRoll: {
    query: 'seed=9&w=risky',
    run: async (page) => {
      await page.evaluate(() => window.__robots.arrange({ my: [12, 30], robots: [[12, 27], [10, 33], [4, 12], [18, 50], [20, 8], [3, 40]], heaps: [[14, 26, 2], [7, 44, 3]] }));
      await settle(page, 400);
      await page.evaluate(() => { window.__robots.keys('w'); });
      await run(page, 2100);
    },
  },
  level: {
    query: 'seed=12',
    run: async (page) => {
      await page.evaluate(() => window.__robots.arrange({ my: [12, 30], robots: [[9, 20], [15, 20]], heaps: [[5, 40, 2]] }));
      await settle(page, 400);
      await page.evaluate(() => { window.__robots.keys('w'); });
      await run(page, 1500);
    },
  },
  start: {
    query: 'seed=1984',
    run: async (page) => { await settle(page, 1500); },
  },
  crowded: {
    query: 'seed=77&a=1',
    run: async (page) => {
      await page.evaluate(() => { window.__robots.keys('..'); });
      await run(page, 1400);
    },
  },
  chain: {
    query: 'seed=5',
    run: async (page) => {
      await page.evaluate((c) => window.__robots.arrange(c), CHAIN);
      await settle(page, 600);
      await page.evaluate(() => { window.__robots.turnNoWait('w'); });
      await settle(page, 900);
      await page.evaluate(() => { window.__robots.turnNoWait(''); });
      await settle(page, 900);
      await page.evaluate(() => { window.__robots.turnNoWait(''); });
      await settle(page, 560);
    },
  },
  chainAfter: {
    query: 'seed=5',
    run: async (page) => {
      await page.evaluate((c) => window.__robots.arrange(c), CHAIN);
      await settle(page, 600);
      for (let k = 0; k < 3; k++) { await page.evaluate(() => { window.__robots.turnNoWait('w'); }); await settle(page, 1400); }
    },
  },
  preview: {
    query: 'seed=5',
    run: async (page) => {
      await page.evaluate((c) => window.__robots.arrange(c), CHAIN);
      await settle(page, 800);
    },
  },
  teleport: {
    query: 'seed=42',
    run: async (page) => {
      await settle(page, 600);
      await page.evaluate(() => { window.__robots.turnNoWait('t'); });
      await settle(page, 560);
    },
  },
  classic: {
    query: 'seed=1984&view=classic',
    run: async (page) => { await page.evaluate(() => { window.__robots.keys('llll'); }); await run(page, 1500); },
  },
  split: {
    query: 'seed=1984&view=split',
    run: async (page) => { await page.evaluate(() => { window.__robots.keys('lk'); }); await run(page, 1400); },
  },
};
