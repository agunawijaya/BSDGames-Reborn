import test from 'node:test';
import assert from 'node:assert/strict';
import { AdventureEngine } from '../src/engine/adventure.js';

test('T-01 Smoke Test: Start at End of Road', () => {
  const engine = new AdventureEngine();
  assert.equal(engine.currentLoc, 1);
  assert.equal(engine.inventory.length, 0);
  assert.equal(engine.turns, 0);
});

test('T-02 5-Letter Parser Truncation', () => {
  const engine = new AdventureEngine();
  const res1 = engine.parser.parse('INVENTORY');
  const res2 = engine.parser.parse('INVEN');

  assert.equal(res1.valid, true);
  assert.equal(res2.valid, true);
  assert.equal(res1.verb, 'inventory');
  assert.equal(res2.verb, 'inventory');
});

test('T-03 Darkness & Pit Plunge Rule', () => {
  const engine = new AdventureEngine();
  // Enter building, take keys, leave lamp
  engine.execute('in');
  assert.equal(engine.currentLoc, 3);
  engine.execute('take keys');
  assert.equal(engine.inventory.includes('keys'), true);
  engine.execute('out');
  assert.equal(engine.currentLoc, 1);

  // Walk down to depression
  engine.execute('south');
  assert.equal(engine.currentLoc, 4);
  engine.execute('south');
  assert.equal(engine.currentLoc, 7);
  engine.execute('south');
  assert.equal(engine.currentLoc, 8); // Outside Grate

  // Unlock then open grate (3 distinct physical states)
  engine.execute('unlock grate');
  assert.equal(engine.objects.grate.locked, false);
  assert.equal(engine.objects.grate.open, false);
  engine.execute('open grate');
  assert.equal(engine.objects.grate.open, true);

  // Step into cave beneath grate (naturally lit by daylight filtering from surface)
  engine.execute('down');
  assert.equal(engine.currentLoc, 9); // Below steel grate
  assert.equal(engine.isDark(9), false); // Still visible due to grate daylight

  // Crawl west into Cobble Crawl (enters subterranean dark)
  engine.execute('west');
  assert.equal(engine.currentLoc, 10); // Room 10: Cobble Crawl
  assert.equal(engine.isDark(10), true); // Pitch dark without lamp

  // Moving while in pitch dark causes fatal plunge
  engine.execute('west');
  assert.equal(engine.numDeaths, 1);
  assert.equal(engine.currentLoc, 3); // Resurrected in building
});

test('T-04 Magic Portal Teleportation (XYZZY & PLUGH)', () => {
  const engine = new AdventureEngine();
  // Warp to Debris Room
  engine.currentLoc = 11;
  engine.objects.lamp.lit = true;
  engine.inventory.push('lamp');

  // Test XYZZY
  engine.execute('xyzzy');
  assert.equal(engine.currentLoc, 3); // Inside Building

  engine.execute('xyzzy');
  assert.equal(engine.currentLoc, 11); // Back to Debris Room

  // Test PLUGH
  engine.currentLoc = 33; // Y2 Cavern
  engine.execute('plugh');
  assert.equal(engine.currentLoc, 3); // Back to Building
});

test('T-05 Black Rod & Crystal Bridge Across Fissure', () => {
  const engine = new AdventureEngine();
  engine.currentLoc = 17; // East Bank of Fissure
  engine.inventory.push('rod', 'lamp');
  engine.objects.lamp.lit = true;
  engine.dwarfManager.dwarves = []; // Deterministic test without random dwarf ambushes

  // Cannot cross without bridge
  engine.execute('west');
  assert.equal(engine.currentLoc, 17); // Blocked

  // Wave rod to create crystal bridge
  engine.execute('wave rod');
  assert.equal(engine.objects.fissure.bridged, true);

  // Cross bridge to west side
  engine.execute('west');
  assert.equal(engine.currentLoc, 27); // West side of fissure

  // Wave rod again collapses the bridge
  engine.execute('wave rod');
  assert.equal(engine.objects.fissure.bridged, false);
});

test('T-06 Bird vs Snake Puzzle', () => {
  const engine = new AdventureEngine();
  engine.dwarfManager.dwarves = []; // Deterministic test
  engine.currentLoc = 19; // Hall of the Mountain King
  engine.inventory.push('bird', 'lamp');
  engine.objects.lamp.lit = true;
  assert.equal(engine.objects.snake.alive, true);

  // Cannot go north while snake blocks path
  engine.execute('north');
  assert.equal(engine.currentLoc, 19);

  // Drop bird drives snake away
  engine.execute('drop bird');
  assert.equal(engine.objects.snake.alive, false);

  // Path is now cleared
  engine.execute('north');
  assert.equal(engine.currentLoc, 28);
});

test('T-07 Slaying Green Dragon & Securing Persian Rug', () => {
  const engine = new AdventureEngine();
  engine.dwarfManager.dwarves = []; // Deterministic test
  engine.currentLoc = 115; // Dragon Lair
  engine.inventory.push('lamp');
  engine.objects.lamp.lit = true;
  assert.equal(engine.objects.dragon.alive, true);

  // Cannot take rug while dragon is alive
  engine.execute('take rug');
  assert.equal(engine.inventory.includes('persian_rug'), false);

  // Slay dragon with bare hands
  engine.execute('attack dragon');
  assert.equal(engine.objects.dragon.alive, false);

  // Can now take rug
  engine.execute('take rug');
  assert.equal(engine.inventory.includes('persian_rug'), true);
});

test('T-08 Fragile Ming Vase Drop', () => {
  const engine = new AdventureEngine();
  engine.currentLoc = 11;
  engine.inventory.push('ming_vase');

  // Drop on stone shatters vase
  engine.execute('drop vase');
  assert.equal(engine.objects.ming_vase.intact, false);

  // Reset and test safe drop on pillow
  engine.objects.ming_vase.intact = true;
  engine.objects.pillow.initialLoc = 11;
  engine.inventory.push('ming_vase');
  engine.execute('drop vase');
  assert.equal(engine.objects.ming_vase.intact, true);
});

test('T-09 Carrying Capacity Constraint (Max 7 items)', () => {
  const engine = new AdventureEngine();
  engine.currentLoc = 3; // Building has keys, food, bottle
  engine.inventory = ['1', '2', '3', '4', '5', '6', '7']; // 7 items full

  engine.execute('take keys');
  assert.equal(engine.inventory.includes('keys'), false); // Refused
  assert.equal(engine.inventory.length, 7);
});

test('T-10 Treasure Deposit Scoring', () => {
  const engine = new AdventureEngine();
  engine.currentLoc = 3; // Inside Building
  const initialScore = engine.score;

  // Deposit gold nugget in building
  engine.inventory.push('gold_nugget');
  engine.execute('drop nugget');
  assert.equal(engine.score > initialScore, true);
  assert.equal(engine.score, initialScore + 12);
});

test('T-11 Mid-Game Reset (Begin New Expedition)', () => {
  const engine = new AdventureEngine();
  let msgCount = 0;
  engine.on('message', () => { msgCount++; });

  // Play a few turns, advance to cave, take items
  engine.execute('south'); // Room 4
  engine.execute('south'); // Room 7
  engine.execute('down');  // Room 8
  engine.inventory.push('keys', 'lamp');
  engine.score = 50;
  engine.turns = 12;
  assert.equal(engine.currentLoc, 8);
  assert.equal(engine.inventory.length, 2);

  // Trigger full reset to zero
  engine.reset();

  assert.equal(engine.currentLoc, 1);
  assert.equal(engine.turns, 0);
  assert.equal(engine.score, 32);
  assert.equal(engine.inventory.length, 0);
  assert.equal(engine.visitedLocs.size, 1);
  assert.equal(engine.visitedLocs.has(1), true);

  // Verify event listeners still fire after reset
  const prevCount = msgCount;
  engine.execute('inventory');
  assert.equal(msgCount > prevCount, true);
});

test('T-12 Dwarf Combat & Elvish Resurrection Event', () => {
  const engine = new AdventureEngine();
  let resurrectData = null;
  engine.on('death_resurrect', (data) => {
    resurrectData = data;
  });

  const initialScore = engine.score;
  engine.currentLoc = 19; // Hall of the Mountain King
  engine.inventory.push('axe');

  // Throw axe at room without dwarf
  engine.dwarfManager.dwarves = [];
  engine.execute('throw axe');
  assert.equal(engine.inventory.includes('axe'), false);
  assert.equal(engine.objects.axe.initialLoc, 19);

  // Take axe back and spawn a dwarf
  engine.inventory.push('axe');
  engine.dwarfManager.dwarves = [{ id: 1, loc: 19, oldLoc: 19, seen: true, alive: true }];
  engine.execute('throw axe');
  assert.equal(engine.inventory.includes('axe'), false);

  // Trigger death and verify resurrection event payload & score penalty
  const scoreBeforeDeath = engine.score;
  engine.die('axe');
  assert.equal(engine.numDeaths, 1);
  assert.equal(engine.currentLoc, 3);
  assert.equal(engine.score, scoreBeforeDeath - 10);
  assert.notEqual(resurrectData, null);
  assert.equal(resurrectData.cause, 'axe');
  assert.equal(resurrectData.livesRemaining, 2);
  assert.equal(resurrectData.penalty, 10);
  assert.equal(resurrectData.isGameOver, false);
});

test('T-13 Walkthrough Excursions 1 & 2 (Inventory Capacity & Routing QA)', () => {
  const engine = new AdventureEngine();
  engine.dwarfManager.dwarves = []; // deterministic

  // Excursion 1: Gold Nugget & Diamonds via Fissure
  const excursion1 = [
    'in', 'take keys', 'take lamp', 'out',
    'south', 'south', 'south', 'unlock grate', 'open grate', 'down',
    'light lamp', 'west', 'take cage', 'west', 'take rod',
    'west', 'west', 'drop rod', 'take bird', 'take rod',
    'west', 'down', 'down', 'take nugget', 'up',
    'west', 'wave rod', 'west', 'take diamonds',
    'east', 'east', 'up', 'east', 'east', 'east', 'xyzzy',
    'drop diamonds', 'drop nugget', 'drop keys', 'drop cage', 'drop rod'
  ];

  for (const cmd of excursion1) {
    engine.execute(cmd);
    assert.equal(engine.inventory.length <= 7, true, `Inventory overflow at ${cmd}`);
  }

  assert.equal(engine.currentLoc, 3);
  assert.equal(engine.objects.diamonds.initialLoc, 3);
  assert.equal(engine.objects.gold_nugget.initialLoc, 3);

  // Excursion 2: Snake, Silver, Jewelry & Coins
  const excursion2 = [
    'xyzzy',
    'west', 'west', 'west', 'down',
    'south', 'drop bird',
    'north', 'take silver',
    'south', 'south', 'take jewelry',
    'north', 'west', 'take coins',
    'east', 'north', 'north',
    'plugh',
    'drop silver', 'drop jewelry', 'drop coins'
  ];

  for (const cmd of excursion2) {
    engine.execute(cmd);
    assert.equal(engine.inventory.length <= 7, true, `Inventory overflow at ${cmd}`);
  }

  assert.equal(engine.currentLoc, 3);
  assert.equal(engine.objects.silver_bars.initialLoc, 3);
  assert.equal(engine.objects.jewelry.initialLoc, 3);
  assert.equal(engine.objects.diamond_coins.initialLoc, 3);
  assert.equal(engine.score >= 110, true);
});


