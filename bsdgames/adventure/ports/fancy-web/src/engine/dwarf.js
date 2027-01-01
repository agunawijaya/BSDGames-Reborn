// Colossal Cave Adventure — Dwarf & Pirate Subsystem
export class DwarfManager {
  constructor(engine) {
    this.engine = engine;
    this.dflag = 0; // 0 = dormant, 1 = first seen, 2 = full assault
    this.dwarves = [
      { id: 1, loc: 19, oldLoc: 19, seen: false, alive: true },
      { id: 2, loc: 27, oldLoc: 27, seen: false, alive: true },
      { id: 3, loc: 33, oldLoc: 33, seen: false, alive: true },
      { id: 4, loc: 44, oldLoc: 44, seen: false, alive: true },
      { id: 5, loc: 115, oldLoc: 115, seen: false, alive: true }
    ];
    this.pirate = { loc: 114, oldLoc: 114, seen: false, active: true };
    this.axeDropped = false;
  }

  tick() {
    const loc = this.engine.currentLoc;

    // Dwarves only activate deep in the cave (loc >= 15) and not in building or surface
    if (loc < 15 || loc === 33) return;

    if (this.dflag === 0) {
      if (loc >= 15) {
        this.dflag = 1;
        this.engine.emit('message', {
          type: 'dwarf_warning',
          text: 'A little dwarf just walked around a corner, saw you, threw a little axe at you which missed, cursed, and ran away!'
        });
        this.engine.objects.axe.initialLoc = loc;
        this.axeDropped = true;
        this.engine.score += 25; // First encounter bonus per spec
      }
      return;
    }

    if (this.dflag === 1) {
      // 20% chance to activate full dwarf stalkers
      if (Math.random() < 0.25) {
        this.dflag = 2;
      }
    }

    if (this.dflag === 2) {
      this.processDwarfTurn(loc);
    }
  }

  processDwarfTurn(playerLoc) {
    // Check if any active dwarf is in the same room
    for (const d of this.dwarves) {
      if (!d.alive) continue;

      if (d.loc === playerLoc) {
        this.engine.emit('message', {
          type: 'danger',
          text: 'A fierce little dwarf suddenly leaps out from the shadows with a battle axe!'
        });

        // 3-way outcome roll per canonical rules:
        // ~33% Fatal strike
        // ~33% Near miss (whizzes past ear, sparks on granite)
        // ~34% Clean miss (clatters onto stone floor)
        const roll = Math.random();
        if (roll < 0.33) {
          this.engine.emit('message', {
            type: 'death',
            text: 'The dwarf throws his battle axe with deadly precision! It strikes you squarely in the chest, cutting your breath short!'
          });
          this.engine.die('axe');
        } else if (roll < 0.66) {
          this.engine.emit('message', {
            type: 'danger',
            text: 'The dwarf hurls a battle axe! It whizzes past your ear and sparks furiously against the granite wall!'
          });
          if (this.engine.objects.axe) {
            this.engine.objects.axe.initialLoc = playerLoc;
          }
        } else {
          this.engine.emit('message', {
            type: 'system',
            text: 'The dwarf throws an axe at you, but misses completely. The iron blade clatters harmlessly onto the stone floor!'
          });
          if (this.engine.objects.axe) {
            this.engine.objects.axe.initialLoc = playerLoc;
          }
        }
        break;
      }
    }
  }

  killDwarfAt(loc) {
    const d = this.dwarves.find(d => d.loc === loc && d.alive);
    if (d) {
      d.alive = false;
      return true;
    }
    return false;
  }
}
