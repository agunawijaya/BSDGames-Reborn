// Colossal Cave Adventure — Pure Core Engine
import { LOCATIONS, OBJECTS } from './data.js';
import { AdventureParser } from './parser.js';
import { DwarfManager } from './dwarf.js';

export class AdventureEngine {
  constructor() {
    this.parser = new AdventureParser();
    this.listeners = [];
    this.reset();
  }

  reset() {
    this.currentLoc = 1; // End of Road
    this.oldLoc = 1;
    this.turns = 0;
    this.batteryLimit = 330; // Max oil ticks per spec
    this.isDead = false;
    this.numDeaths = 0;
    this.maxDeaths = 3;
    this.isVictory = false;
    this.score = 32; // Initial score baseline

    // Deep clone locations and objects
    this.locations = JSON.parse(JSON.stringify(LOCATIONS));
    this.objects = JSON.parse(JSON.stringify(OBJECTS));

    this.inventory = [];
    this.visitedLocs = new Set([1]);
    this.dwarfManager = new DwarfManager(this);
    this.history = [];
  }

  on(event, callback) {
    this.listeners.push({ event, callback });
  }

  emit(event, data) {
    this.listeners
      .filter(l => l.event === event)
      .forEach(l => l.callback(data));
  }

  saveSnapshot() {
    return {
      currentLoc: this.currentLoc,
      turns: this.turns,
      batteryLimit: this.batteryLimit,
      score: this.score,
      inventory: [...this.inventory],
      objects: JSON.parse(JSON.stringify(this.objects)),
      visitedLocs: Array.from(this.visitedLocs)
    };
  }

  restoreSnapshot(snapshot) {
    this.currentLoc = snapshot.currentLoc;
    this.turns = snapshot.turns;
    this.batteryLimit = snapshot.batteryLimit;
    this.score = snapshot.score;
    this.inventory = [...snapshot.inventory];
    this.objects = JSON.parse(JSON.stringify(snapshot.objects));
    this.visitedLocs = new Set(snapshot.visitedLocs);
    this.emit('state_changed');
  }

  isDark(loc = this.currentLoc) {
    const locDef = this.locations[loc];
    if (locDef && locDef.isLit) return false;

    // Check if player or room has a lit lamp
    const lamp = this.objects.lamp;
    const playerHasLitLamp = this.inventory.includes('lamp') && lamp.lit && this.batteryLimit > 0;
    const roomHasLitLamp = lamp.initialLoc === loc && lamp.lit && this.batteryLimit > 0;

    return !(playerHasLitLamp || roomHasLitLamp);
  }

  execute(rawCmd) {
    const trimmed = (rawCmd || '').trim();
    if (!trimmed) return;

    this.turns++;
    this.history.push(this.saveSnapshot());

    // Decrement lamp oil when lit
    if (this.objects.lamp.lit && this.batteryLimit > 0) {
      this.batteryLimit--;
      if (this.batteryLimit === 30) {
        this.emit('message', { type: 'warning', text: 'Your lamp is dimming! It will soon burn out without fresh batteries.' });
      } else if (this.batteryLimit <= 0) {
        this.objects.lamp.lit = false;
        this.emit('message', { type: 'danger', text: 'Your lamp has burned out completely!' });
      }
    }

    this.emit('cmd_echo', trimmed);

    const parsed = this.parser.parse(trimmed);
    if (!parsed.valid) {
      this.emit('message', { type: 'system', text: parsed.error || `I do not understand "${trimmed}".` });
      this.emit('state_changed');
      return;
    }

    if (parsed.type === 'movement') {
      this.handleMovement(parsed.direction);
    } else if (parsed.type === 'magic') {
      this.handleMagic(parsed.verb);
    } else if (parsed.type === 'action') {
      this.handleAction(parsed.verb, parsed.noun);
    }

    // Process Dwarf turn
    this.dwarfManager.tick();

    this.emit('state_changed');
  }

  handleMovement(dir) {
    const room = this.locations[this.currentLoc];
    if (!room) return;

    let targetLoc = room.exits[dir];

    // Conditional Puzzle Checks
    // 1. Grate lock check
    if (this.currentLoc === 8 && (dir === 'down' || dir === 'in' || dir === 'enter' || dir === 'grate')) {
      if (this.objects.grate.locked || !this.objects.grate.open) {
        this.emit('message', { type: 'system', text: 'The steel grate is locked firmly in the concrete!' });
        return;
      }
    }
    if (this.currentLoc === 9 && (dir === 'up' || dir === 'out' || dir === 'grate')) {
      if (this.objects.grate.locked || !this.objects.grate.open) {
        this.emit('message', { type: 'system', text: 'The steel grate is closed shut from above!' });
        return;
      }
    }

    // 2. Fissure Crystal Bridge Check
    if (this.currentLoc === 17 && (dir === 'west' || dir === 'bridge' || dir === 'cross')) {
      if (!this.objects.fissure.bridged) {
        this.emit('message', { type: 'danger', text: 'The fissure is far too wide to jump across! Pitch-black chasm yawns below.' });
        return;
      }
    }
    if (this.currentLoc === 27 && (dir === 'east' || dir === 'bridge' || dir === 'cross')) {
      if (!this.objects.fissure.bridged) {
        this.emit('message', { type: 'danger', text: 'There is no bridge here to cross the gaping chasm!' });
        return;
      }
    }

    // 3. Snake Blocking Mountain King
    if (this.currentLoc === 19 && (dir === 'north' || dir === 'south') && this.objects.snake.alive) {
      this.emit('message', { type: 'danger', text: 'The fierce green snake bars your way! It rears back, hissing furiously.' });
      return;
    }

    if (!targetLoc) {
      this.emit('message', { type: 'system', text: `You can't go ${dir.toUpperCase()} from here.` });
      return;
    }

    // Darkness check: moving in dark causes pit plunge
    if (this.isDark(this.currentLoc)) {
      this.emit('message', {
        type: 'death',
        text: 'You fell into a pit and broke your neck!'
      });
      this.die('pit');
      return;
    }

    this.oldLoc = this.currentLoc;
    this.currentLoc = targetLoc;
    this.visitedLocs.add(targetLoc);

    this.describeRoom();
  }

  handleMagic(word) {
    if (word === 'xyzzy') {
      if (this.currentLoc === 11) { // Debris Room -> Building
        this.currentLoc = 3;
        this.visitedLocs.add(3);
        this.emit('message', { type: 'magic', text: 'Everything blurs in a flash of purple arcane mist... You appear inside the Wellhouse Building!' });
        this.describeRoom();
      } else if (this.currentLoc === 3) { // Building -> Debris Room
        this.currentLoc = 11;
        this.visitedLocs.add(11);
        this.emit('message', { type: 'magic', text: 'A hollow voice echoes. You materialize back in the Debris Room!' });
        this.describeRoom();
      } else {
        this.emit('message', { type: 'system', text: 'Nothing happens. (XYZZY only resonates between the Building and Debris Room).' });
      }
    } else if (word === 'plugh') {
      if (this.currentLoc === 33) { // Y2 -> Building
        this.currentLoc = 3;
        this.visitedLocs.add(3);
        this.emit('message', { type: 'magic', text: 'A hollow voice says "Plugh". You vanish and reappear inside the Building!' });
        this.describeRoom();
      } else if (this.currentLoc === 3) {
        this.currentLoc = 33;
        this.visitedLocs.add(33);
        this.emit('message', { type: 'magic', text: 'A swirl of wind takes you to the Y2 Cavern!' });
        this.describeRoom();
      } else {
        this.emit('message', { type: 'system', text: 'Nothing happens.' });
      }
    } else if (word === 'plover') {
      if (this.currentLoc === 100) {
        this.currentLoc = 33;
        this.describeRoom();
      } else if (this.currentLoc === 33) {
        this.currentLoc = 100;
        this.describeRoom();
      }
    }
  }

  handleAction(verb, noun) {
    switch (verb) {
      case 'look':
        this.describeRoom(true);
        break;
      case 'inventory':
        this.describeInventory();
        break;
      case 'take':
        this.actionTake(noun);
        break;
      case 'drop':
        this.actionDrop(noun);
        break;
      case 'open':
        this.actionOpen(noun || (this.currentLoc === 8 || this.currentLoc === 9 ? 'grate' : ''));
        break;
      case 'unlock':
        this.actionUnlock(noun || (this.currentLoc === 8 || this.currentLoc === 9 ? 'grate' : ''));
        break;
      case 'close':
        this.actionClose(noun || (this.currentLoc === 8 || this.currentLoc === 9 ? 'grate' : ''));
        break;
      case 'lock':
        this.actionLock(noun || (this.currentLoc === 8 || this.currentLoc === 9 ? 'grate' : ''));
        break;
      case 'light':
        this.actionLight();
        break;
      case 'extinguish':
        this.actionExtinguish();
        break;
      case 'wave':
        this.actionWave(noun);
        break;
      case 'attack':
        this.actionAttack(noun);
        break;
      case 'throw':
        this.actionThrow(noun);
        break;
      case 'feed':
        if (this.currentLoc === 130) {
          if (this.inventory.includes('food')) {
            this.inventory = this.inventory.filter(i => i !== 'food');
            this.objects.bear.pacified = true;
            this.emit('message', { type: 'magic', text: 'The ferocious cave bear eagerly devours the delicious food rations! He looks up at you peacefully, now completely tame.' });
          } else {
            this.emit('message', { type: 'system', text: 'You have nothing to feed the bear with!' });
          }
        } else {
          this.emit('message', { type: 'system', text: 'There is nothing here to feed.' });
        }
        break;
      case 'score':
        this.emit('message', { type: 'system', text: `Your current score is ${this.calculateScore()} points out of a maximum 350.` });
        break;
      case 'undo':
        this.actionUndo();
        break;
      case 'help':
        this.emit('message', { type: 'system', text: 'Commands: LOOK, TAKE [item], DROP [item], UNLOCK GRATE, WAVE ROD, LIGHT LAMP, EXTINGUISH, INVENTORY, XYZZY, PLUGH.' });
        break;
      default:
        this.emit('message', { type: 'system', text: `I don't know how to "${verb}".` });
    }
  }

  describeRoom(forceLong = false) {
    if (this.isDark()) {
      this.emit('message', {
        type: 'danger',
        text: 'It is pitch dark! You are likely to fall into a pit and break your neck. Light your lantern!'
      });
      return;
    }

    const room = this.locations[this.currentLoc];
    if (!room) return;

    this.emit('room_desc', {
      name: room.name,
      text: forceLong ? room.longDesc : room.shortDesc,
      locId: room.id,
      biome: room.biome,
      mazeVariant: room.mazeVariant
    });

    // Describe visible items
    for (const [objKey, obj] of Object.entries(this.objects)) {
      if (obj.initialLoc === this.currentLoc && !this.inventory.includes(objKey)) {
        this.emit('message', { type: 'system', text: obj.desc });
      }
    }
  }

  describeInventory() {
    if (this.inventory.length === 0) {
      this.emit('message', { type: 'system', text: 'You are currently holding nothing.' });
      return;
    }

    const names = this.inventory.map(id => this.objects[id].name);
    this.emit('message', { type: 'system', text: `You are carrying:\n• ${names.join('\n• ')}` });
  }

  actionTake(noun) {
    if (!noun) {
      this.emit('message', { type: 'system', text: 'What do you want to take?' });
      return;
    }

    const targetObjKey = Object.keys(this.objects).find(k => k === noun || this.objects[k].shortName === noun);
    if (!targetObjKey) {
      this.emit('message', { type: 'system', text: `There is no ${noun} here to take.` });
      return;
    }

    const obj = this.objects[targetObjKey];
    if (obj.isFixed) {
      this.emit('message', { type: 'system', text: `You cannot pick that up!` });
      return;
    }

    if (this.inventory.includes(targetObjKey)) {
      this.emit('message', { type: 'system', text: 'You are already carrying it!' });
      return;
    }

    if (obj.initialLoc !== this.currentLoc) {
      this.emit('message', { type: 'system', text: 'It is not here.' });
      return;
    }

    // Special bird catching rule
    if (targetObjKey === 'bird') {
      if (!this.inventory.includes('cage')) {
        this.emit('message', { type: 'system', text: 'You can\'t catch the bird with your bare hands; it simply flutters out of your reach!' });
        return;
      }
      if (this.inventory.includes('rod')) {
        this.emit('message', { type: 'system', text: 'The bird is terrified of the black rod and refuses to let you near!' });
        return;
      }
    }

    // Special dragon guarding Persian rug rule
    if (targetObjKey === 'persian_rug' && this.objects.dragon && this.objects.dragon.alive) {
      this.emit('message', { type: 'danger', text: 'The dragon is lying right on top of the rug! You can\'t take it while the fierce beast is alive.' });
      return;
    }

    // Max 7 items carrying limit per BSD spec
    if (this.inventory.length >= 7) {
      this.emit('message', { type: 'system', text: 'Your hands are full! You can only carry up to 7 items at once.' });
      return;
    }

    this.inventory.push(targetObjKey);
    obj.initialLoc = -1; // -1 = carried

    // Treasure discovery points (+2 pts for discovering treasure)
    if (obj.isTreasure) {
      this.score += 2;
    }

    this.emit('message', { type: 'system', text: `Taken. You picked up the ${obj.name}.` });
  }

  actionDrop(noun) {
    if (!noun) {
      this.emit('message', { type: 'system', text: 'What do you want to drop?' });
      return;
    }

    const targetObjKey = Object.keys(this.objects).find(k => k === noun || this.objects[k].shortName === noun);
    if (!targetObjKey || !this.inventory.includes(targetObjKey)) {
      this.emit('message', { type: 'system', text: `You aren't carrying that!` });
      return;
    }

    const obj = this.objects[targetObjKey];

    // Fragile Ming Vase rule (T-08)
    if (targetObjKey === 'ming_vase') {
      const pillowHere = this.objects.pillow.initialLoc === this.currentLoc;
      if (!pillowHere) {
        obj.intact = false;
        this.emit('message', {
          type: 'danger',
          text: 'The vase drops with a delicate crash and shatters into a thousand pieces!'
        });
        this.inventory = this.inventory.filter(id => id !== targetObjKey);
        obj.initialLoc = this.currentLoc;
        return;
      } else {
        this.emit('message', {
          type: 'system',
          text: 'The delicate vase drops softly onto the velvet pillow without a scratch!'
        });
      }
    }

    // Bird vs Snake rule (T-06)
    if (targetObjKey === 'bird' && this.currentLoc === 19 && this.objects.snake.alive) {
      this.objects.snake.alive = false;
      this.emit('message', {
        type: 'magic',
        text: 'The little bird attacks the green snake, and in an astounding flurry drives the snake away!'
      });
    }

    this.inventory = this.inventory.filter(id => id !== targetObjKey);
    obj.initialLoc = this.currentLoc;

    // Treasure deposit in building (+10-14 pts when deposited in room 3)
    if (obj.isTreasure && this.currentLoc === 3) {
      this.score += obj.points;
      this.emit('message', { type: 'treasure', text: `You deposit the ${obj.name} safely inside the building! (+${obj.points} points)` });
    } else {
      this.emit('message', { type: 'system', text: `Dropped. You placed the ${obj.name} on the ground.` });
    }
  }

  actionUnlock(noun) {
    if (noun === 'grate' && (this.currentLoc === 8 || this.currentLoc === 9)) {
      if (!this.inventory.includes('keys')) {
        this.emit('message', { type: 'system', text: 'You have no keys that fit this lock!' });
        return;
      }
      if (!this.objects.grate.locked) {
        this.emit('message', { type: 'system', text: 'The grate is already unlocked.' });
        return;
      }
      this.objects.grate.locked = false;
      this.emit('message', { type: 'system', text: 'The grate was unlocked. You can now open it.' });
    } else if (noun === 'clam' || noun === 'oyster') {
      this.emit('message', { type: 'system', text: 'A key won\'t open a shell! You need a trident or something to pry it.' });
    } else {
      this.emit('message', { type: 'system', text: 'There is nothing here to unlock.' });
    }
  }

  actionOpen(noun) {
    if (noun === 'grate' && (this.currentLoc === 8 || this.currentLoc === 9)) {
      if (this.objects.grate.locked) {
        this.emit('message', { type: 'system', text: 'The steel grate is securely locked! You must unlock it first with the keys.' });
        return;
      }
      if (this.objects.grate.open) {
        this.emit('message', { type: 'system', text: 'The steel grate is already wide open.' });
        return;
      }
      this.objects.grate.open = true;
      this.emit('message', { type: 'system', text: 'You swing open the heavy steel grate. The dark passage below is clear!' });
    } else if (noun === 'door') {
      this.emit('message', { type: 'system', text: 'The way is barred.' });
    } else if (noun === 'chest') {
      this.emit('message', { type: 'system', text: 'The pirate chest is already open.' });
    } else {
      this.emit('message', { type: 'system', text: 'You cannot open that.' });
    }
  }

  actionClose(noun) {
    if (noun === 'grate' && (this.currentLoc === 8 || this.currentLoc === 9)) {
      if (!this.objects.grate.open) {
        this.emit('message', { type: 'system', text: 'The steel grate is already closed.' });
        return;
      }
      this.objects.grate.open = false;
      this.emit('message', { type: 'system', text: 'You swing the steel grate shut.' });
    } else {
      this.emit('message', { type: 'system', text: 'You cannot close that.' });
    }
  }

  actionLock(noun) {
    if (noun === 'grate' && (this.currentLoc === 8 || this.currentLoc === 9)) {
      if (!this.inventory.includes('keys')) {
        this.emit('message', { type: 'system', text: 'You have no keys!' });
        return;
      }
      if (this.objects.grate.locked && !this.objects.grate.open) {
        this.emit('message', { type: 'system', text: 'The steel grate is already locked.' });
        return;
      }
      this.objects.grate.open = false;
      this.objects.grate.locked = true;
      this.emit('message', { type: 'system', text: 'The steel grate is closed and locked shut.' });
    } else {
      this.emit('message', { type: 'system', text: 'There is nothing here to lock.' });
    }
  }

  actionLight() {
    if (!this.inventory.includes('lamp') && this.objects.lamp.initialLoc !== this.currentLoc) {
      this.emit('message', { type: 'system', text: 'You have no light source!' });
      return;
    }
    if (this.batteryLimit <= 0) {
      this.emit('message', { type: 'danger', text: 'Your lamp battery is dead.' });
      return;
    }
    this.objects.lamp.lit = true;
    this.emit('message', { type: 'system', text: 'Your brass lantern is now glowing with warm light.' });
    this.describeRoom();
  }

  actionExtinguish() {
    this.objects.lamp.lit = false;
    this.emit('message', { type: 'system', text: 'You click off the lantern.' });
    if (this.isDark()) {
      this.emit('message', { type: 'danger', text: 'Total darkness surrounds you.' });
    }
  }

  actionWave(noun) {
    if (noun === 'rod' && (this.inventory.includes('rod') || this.objects.rod.initialLoc === this.currentLoc)) {
      if (this.currentLoc === 17 || this.currentLoc === 27) {
        this.objects.fissure.bridged = !this.objects.fissure.bridged;
        if (this.objects.fissure.bridged) {
          this.emit('message', { type: 'magic', text: 'A magnificent crystal bridge now spans the fissure!' });
        } else {
          this.emit('message', { type: 'magic', text: 'The crystal bridge has vanished!' });
        }
        return;
      } else {
        this.emit('message', { type: 'system', text: 'You wave the black rod, but nothing happens here. Its magic seems attuned to an ancient chasm or fissure.' });
        return;
      }
    }
    this.emit('message', { type: 'system', text: 'You have nothing to wave.' });
  }

  actionThrow(noun) {
    if (!noun) {
      this.emit('message', { type: 'system', text: 'Throw what?' });
      return;
    }
    const item = noun.toLowerCase();
    if (!this.inventory.includes(item)) {
      this.emit('message', { type: 'system', text: "You aren't carrying that!" });
      return;
    }

    if (item === 'axe') {
      this.inventory = this.inventory.filter(i => i !== 'axe');
      if (this.objects.axe) {
        this.objects.axe.initialLoc = this.currentLoc;
      }

      const dwarfPresent = this.dwarfManager.dwarves.some(d => d.loc === this.currentLoc && d.alive);
      if (dwarfPresent) {
        const hit = Math.random() < 0.75;
        if (hit) {
          this.dwarfManager.killDwarfAt(this.currentLoc);
          this.score += 5;
          this.emit('message', {
            type: 'magic',
            text: 'You throw the axe with deadly aim! It strikes the dwarf squarely. The dwarf collapses, vanishes in a cloud of greasy black smoke, and is gone!'
          });
        } else {
          this.emit('message', {
            type: 'danger',
            text: 'You throw the axe, but miss! The dwarf deftly dodges aside and curses at you in a harsh guttural tongue!'
          });
        }
      } else {
        this.emit('message', {
          type: 'system',
          text: 'You throw the axe across the room. It clatters loudly against the far stone wall and drops to the floor.'
        });
      }
      this.describeRoom();
      return;
    }

    if (item === 'food' && this.currentLoc === 130) {
      this.inventory = this.inventory.filter(i => i !== 'food');
      this.objects.bear.pacified = true;
      this.emit('message', { type: 'magic', text: 'The ferocious cave bear eagerly devours the delicious food rations! He looks up at you peacefully, now completely tame.' });
      this.describeRoom();
      return;
    }

    if (item === 'bird' && this.currentLoc === 19 && this.objects.snake.alive) {
      this.inventory = this.inventory.filter(i => i !== 'bird');
      this.objects.snake.alive = false;
      this.objects.bird.initialLoc = 19;
      this.emit('message', { type: 'magic', text: 'The little bird attacks the green snake, driving it away!' });
      this.describeRoom();
      return;
    }

    this.actionDrop(item);
  }

  actionAttack(noun) {
    if (noun === 'dragon' && this.currentLoc === 115 && this.objects.dragon.alive) {
      this.objects.dragon.alive = false;
      this.emit('message', {
        type: 'magic',
        text: 'Congratulations! You have just vanquished a dragon with your bare hands! (Who\'d have thought it possible?)'
      });
      return;
    }
    this.emit('message', { type: 'system', text: 'Violent outbursts will get you nowhere!' });
  }

  actionUndo() {
    if (this.history.length === 0) {
      this.emit('message', { type: 'system', text: 'No turns left to undo.' });
      return;
    }
    const previous = this.history.pop();
    this.restoreSnapshot(previous);
    this.emit('message', { type: 'system', text: 'Turn undone.' });
    this.describeRoom();
  }

  die(cause) {
    this.numDeaths++;
    this.score = Math.max(0, this.score - 10);
    const livesRemaining = Math.max(0, this.maxDeaths - this.numDeaths);
    const isGameOver = this.numDeaths >= this.maxDeaths;

    if (isGameOver) {
      this.isDead = true;
      this.emit('game_over', { cause, finalScore: this.calculateScore() });
    } else {
      this.currentLoc = 3; // Respawn inside building
      this.objects.lamp.lit = true;
      this.emit('message', {
        type: 'danger',
        text: `You have died (${this.numDeaths}/${this.maxDeaths} lives used). A benevolent wizard casts an ancient incantation of rebirth to restore your spirit in the Wellhouse!`
      });
      this.describeRoom();
    }

    this.emit('death_resurrect', {
      cause,
      numDeaths: this.numDeaths,
      maxDeaths: this.maxDeaths,
      livesRemaining,
      penalty: 10,
      isGameOver
    });
  }

  calculateScore() {
    return Math.min(350, this.score);
  }
}
