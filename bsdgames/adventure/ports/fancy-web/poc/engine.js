// Colossal Cave Adventure — POC Mini Game Engine
class AdventureEngine {
  constructor() {
    this.rooms = {
      chasm: {
        id: 'chasm',
        name: 'The Fissure & Crystal Bridge',
        shortDesc: 'You are on one side of a deep chasm spanned by a crystal bridge.',
        longDesc: 'You are in a splendid cavern chamber thirty feet high. A crystal bridge spans a deep, dark misty chasm that drops into blackness. Below, a small glowing subterranean stream flows past stepping stones. Stalactites hang from the ceiling.',
        exits: {
          east: 'hall_of_mists',
          cross: 'hall_of_mists',
          west: 'debris',
          north: 'cavern'
        },
        items: ['iron_key']
      },
      hall_of_mists: {
        id: 'hall_of_mists',
        name: 'The Hall of Mists',
        shortDesc: 'You are in the Hall of Mists.',
        longDesc: 'You are in a vast hall full of swirling white mist. Distant subterranean echoes whisper through the limestone pillars. To the west, the crystal bridge spans the chasm back toward the entrance.',
        exits: {
          west: 'chasm',
          cross: 'chasm'
        },
        items: []
      },
      debris: {
        id: 'debris',
        name: 'The Debris Room',
        shortDesc: 'You are in the Debris Room.',
        longDesc: 'You are in a low room filled with stone debris and dust. A narrow passage leads east toward the chasm. The air smells of damp earth and antiquity.',
        exits: {
          east: 'chasm'
        },
        items: []
      },
      building: {
        id: 'building',
        name: 'Inside the Wellhouse Building',
        shortDesc: 'You are inside the small brick building.',
        longDesc: 'You are inside the wellhouse building at the end of the road. Sunlight streams through the open doorway. A small spring bubbles out of the wall into a brick basin.',
        exits: {
          out: 'debris'
        },
        items: []
      }
    };

    this.items = {
      brass_lantern: { id: 'brass_lantern', name: 'Brass Lantern', icon: '🪔', lit: true, isLightSource: true },
      iron_key: { id: 'iron_key', name: 'Iron Key', icon: '🗝️', desc: 'A heavy brass and iron key.' },
      bottle_water: { id: 'bottle_water', name: 'Bottle of Water', icon: '🍾', desc: 'A glass bottle filled with cool spring water.' },
      tasty_food: { id: 'tasty_food', name: 'Tasty Food', icon: '🍞', desc: 'A package of provisions.' }
    };

    this.currentRoom = 'chasm';
    this.inventory = ['brass_lantern', 'bottle_water', 'tasty_food'];
    this.turns = 14;
    this.score = 32;
    this.oilTurnsLeft = 270; // out of 330 turns (82%)
    this.maxOilTurns = 330;
    this.visitedRooms = new Set(['debris', 'chasm']);
    this.listeners = [];
  }

  subscribe(listener) {
    this.listeners.push(listener);
  }

  notify(event) {
    this.listeners.forEach(fn => fn(event, this));
  }

  isDark() {
    const lamp = this.items.brass_lantern;
    const carryingLamp = this.inventory.includes('brass_lantern');
    const lampInRoom = this.rooms[this.currentRoom].items.includes('brass_lantern');
    const hasLight = (carryingLamp || lampInRoom) && lamp.lit;
    return !hasLight && this.currentRoom !== 'building';
  }

  execute(rawCmd) {
    const cmd = rawCmd.trim().toLowerCase();
    if (!cmd) return;

    this.turns++;
    if (this.items.brass_lantern.lit && this.oilTurnsLeft > 0) {
      this.oilTurnsLeft = Math.max(0, this.oilTurnsLeft - 1);
    }

    this.notify({ type: 'cmd_echo', text: `> ${rawCmd}` });

    // Handle commands
    if (cmd === 'look' || cmd === 'l') {
      this.describeRoom(true);
    } else if (cmd === 'take key' || cmd === 'get key' || cmd === 'take iron key') {
      this.takeItem('iron_key');
    } else if (cmd.startsWith('take ') || cmd.startsWith('get ')) {
      const target = cmd.replace(/^(take|get)\s+/, '');
      this.takeItem(target);
    } else if (cmd.startsWith('drop ')) {
      const target = cmd.replace(/^drop\s+/, '');
      this.dropItem(target);
    } else if (cmd === 'cross bridge' || cmd === 'cross' || cmd === 'bridge' || cmd === 'east' || cmd === 'e') {
      this.move('east');
    } else if (cmd === 'west' || cmd === 'w') {
      this.move('west');
    } else if (cmd === 'toggle lamp' || cmd === 'toggle lantern') {
      this.toggleLamp();
    } else if (cmd === 'light lamp' || cmd === 'lamp on') {
      this.setLamp(true);
    } else if (cmd === 'extinguish lamp' || cmd === 'lamp off') {
      this.setLamp(false);
    } else if (cmd === 'xyzzy') {
      this.handleXyzzy();
    } else if (cmd === 'help') {
      this.notify({
        type: 'system_msg',
        text: 'Commands you can try: LOOK, TAKE KEY, DROP KEY, CROSS BRIDGE, WEST, EAST, TOGGLE LAMP, XYZZY.'
      });
    } else {
      this.notify({
        type: 'system_msg',
        text: `I don't know how to "${rawCmd}". Try: LOOK, TAKE KEY, CROSS BRIDGE, TOGGLE LAMP, or XYZZY.`
      });
    }

    this.notify({ type: 'state_changed' });
  }

  describeRoom(forceLong = false) {
    if (this.isDark()) {
      this.notify({
        type: 'danger_msg',
        text: 'It is pitch black! You are likely to fall into a pit and break your neck if you stumble around in the dark. Light your lantern!'
      });
      return;
    }

    const room = this.rooms[this.currentRoom];
    const text = forceLong ? room.longDesc : room.shortDesc;
    this.notify({ type: 'room_desc', text, roomName: room.name });

    // Describe visible items
    if (room.items.length > 0) {
      const itemNames = room.items.map(id => this.items[id]?.name || id).join(', ');
      this.notify({
        type: 'system_msg',
        text: `There is a ${itemNames} lying on the stone floor here.`
      });
    }
  }

  move(dir) {
    const room = this.rooms[this.currentRoom];
    const nextRoomId = room.exits[dir] || (dir === 'east' ? room.exits.cross : null);

    if (!nextRoomId) {
      this.notify({ type: 'system_msg', text: `You can't go ${dir.toUpperCase()} from here.` });
      return;
    }

    if (this.isDark()) {
      this.notify({
        type: 'danger_msg',
        text: 'You stumble blindly into the jagged darkness and scrape your shins on sharp rocks! Fortunately, you don\'t fall into the chasm.'
      });
    }

    this.currentRoom = nextRoomId;
    this.visitedRooms.add(nextRoomId);

    if (nextRoomId === 'hall_of_mists') {
      this.notify({ type: 'system_msg', text: 'You carefully walk across the crystal arch over the chasm into the Hall of Mists.' });
    } else if (nextRoomId === 'chasm') {
      this.notify({ type: 'system_msg', text: 'You cross back westward over the crystal bridge to the chasm ledge.' });
    }

    this.describeRoom(true);
  }

  takeItem(itemId) {
    const room = this.rooms[this.currentRoom];
    const actualId = itemId.includes('key') ? 'iron_key' : itemId;

    if (!room.items.includes(actualId)) {
      this.notify({ type: 'system_msg', text: 'There is no such item here to take.' });
      return;
    }

    if (this.inventory.length >= 7) {
      this.notify({ type: 'system_msg', text: 'Your satchel is full! You can only carry 7 items at once.' });
      return;
    }

    room.items = room.items.filter(id => id !== actualId);
    this.inventory.push(actualId);
    this.score += 5;

    const item = this.items[actualId];
    this.notify({
      type: 'system_msg',
      text: `Taken. You place the ${item.name} into your satchel (+5 points).`
    });
  }

  dropItem(itemId) {
    const actualId = itemId.includes('key') ? 'iron_key' : itemId;

    if (!this.inventory.includes(actualId)) {
      this.notify({ type: 'system_msg', text: 'You are not carrying that item.' });
      return;
    }

    this.inventory = this.inventory.filter(id => id !== actualId);
    this.rooms[this.currentRoom].items.push(actualId);

    const item = this.items[actualId];
    this.notify({
      type: 'system_msg',
      text: `Dropped. You place the ${item.name} onto the stone ground.`
    });
  }

  toggleLamp() {
    const lamp = this.items.brass_lantern;
    this.setLamp(!lamp.lit);
  }

  setLamp(lit) {
    const lamp = this.items.brass_lantern;
    lamp.lit = lit;
    if (lit) {
      this.notify({
        type: 'system_msg',
        text: 'Your brass lantern is now glowing with warm, golden light.'
      });
      this.describeRoom(false);
    } else {
      this.notify({
        type: 'danger_msg',
        text: 'You click off the lantern. Total darkness envelopes you.'
      });
      this.describeRoom(false);
    }
  }

  handleXyzzy() {
    if (this.currentRoom === 'debris') {
      this.currentRoom = 'building';
      this.visitedRooms.add('building');
      this.notify({
        type: 'magic_msg',
        text: 'A hollow voice says "Plugh". Everything blurs in a flash of purple arcane mist... You appear inside the Wellhouse Building!'
      });
      this.describeRoom(true);
    } else if (this.currentRoom === 'building') {
      this.currentRoom = 'debris';
      this.notify({
        type: 'magic_msg',
        text: 'Everything blurs in a swirl of mystic purple air... You materialize back in the Debris Room!'
      });
      this.describeRoom(true);
    } else {
      this.notify({
        type: 'system_msg',
        text: 'Nothing happens. (The magic word XYZZY only resonates between the Building and Debris Room).'
      });
    }
  }
}

// Global engine instance
window.engine = new AdventureEngine();
