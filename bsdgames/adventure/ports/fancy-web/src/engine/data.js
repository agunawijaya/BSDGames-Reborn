// Colossal Cave Adventure — Canonical Game Database
// Extracted from original Crowther & Woods (1976/1977) and BSD C glorkz specifications.

export const BIOMES = {
  SURFACE: 'surface',
  UPPER_CAVE: 'upper_cave',
  CATHEDRAL: 'cathedral',
  MAZE_ALIKE: 'maze_alike',
  MAZE_DIFFERENT: 'maze_different',
  SUBTERRANEAN_RIVER: 'subterranean_river',
  DEEP_CAVERNS: 'deep_caverns',
  ENDGAME_VAULT: 'endgame_vault'
};

export const LOCATIONS = {
  1: {
    id: 1,
    name: 'End of Road',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are at the end of a road before a small brick building.',
    longDesc: 'You are standing at the end of a road before a small brick building. Around you is a forest. A small stream flows out of the building and down a gully.',
    exits: {
      west: 2,
      up: 2,
      north: 5,
      south: 4,
      east: 3,
      in: 3,
      enter: 3,
      building: 3,
      stream: 4,
      gully: 4,
      down: 4,
      forest: 5,
      depression: 8
    }
  },
  2: {
    id: 2,
    name: 'Hill in Forest',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are on top of a hill overlooking the forest.',
    longDesc: 'You have walked up a hill, still in the forest. The road slopes back down the other side of the hill. There is a building in the distance.',
    exits: {
      road: 1,
      east: 1,
      down: 1,
      forest: 5,
      north: 5,
      south: 4
    }
  },
  3: {
    id: 3,
    name: 'Inside Building',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are inside the building.',
    longDesc: 'You are inside a building, a well house for a large spring. Sunlight streams through the open doorway. A small spring bubbles out of the wall into a brick basin.',
    exits: {
      out: 1,
      exit: 1,
      west: 1,
      leave: 1,
      xyzzy: 11,
      plugh: 33
    }
  },
  4: {
    id: 4,
    name: 'Valley by Stream',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are in a valley in the forest beside a tumbling stream.',
    longDesc: 'You are in a valley in the forest beside a stream tumbling along a rocky bed.',
    exits: {
      up: 1,
      north: 1,
      road: 1,
      forest: 5,
      east: 5,
      west: 5,
      down: 7,
      south: 7,
      stream: 7,
      depression: 8
    }
  },
  5: {
    id: 5,
    name: 'Open Forest',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are in open forest.',
    longDesc: 'You are in open forest, with a deep valley to one side.',
    exits: {
      valley: 4,
      east: 4,
      down: 4,
      forest: 5,
      north: 5,
      south: 4,
      road: 1,
      west: 2
    }
  },
  7: {
    id: 7,
    name: 'At Slit In Streambed',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'At your feet the stream splashes into a 2-inch slit in the rock.',
    longDesc: 'At your feet all the water of the stream splashes into a 2-inch slit in the rock. Downstream the streambed is bare rock.',
    exits: {
      up: 4,
      north: 4,
      valley: 4,
      forest: 5,
      east: 5,
      west: 5,
      down: 8,
      south: 8,
      rock: 8,
      bed: 8,
      depression: 8
    }
  },
  8: {
    id: 8,
    name: 'Outside Grate',
    biome: BIOMES.SURFACE,
    isLit: true,
    shortDesc: 'You are in a 20-foot depression with a strong steel grate.',
    longDesc: 'You are in a 20-foot depression floored with bare dirt. Set into the dirt is a strong steel grate mounted in concrete. A dry streambed leads into the depression.',
    exits: {
      forest: 5,
      east: 5,
      west: 5,
      up: 7,
      north: 7,
      stream: 7,
      down: 9,
      in: 9,
      enter: 9,
      grate: 9
    }
  },
  9: {
    id: 9,
    name: 'Below Steel Grate',
    biome: BIOMES.UPPER_CAVE,
    isLit: true, // Natural daylight filters down through the steel grate
    shortDesc: 'You are in a small chamber beneath a 3x3 steel grate.',
    longDesc: 'You are in a small chamber beneath a 3x3 steel grate to the surface. A low crawl over cobbles leads inward to the west.',
    exits: {
      up: 8,
      out: 8,
      grate: 8,
      west: 10,
      crawl: 10,
      cobbles: 10,
      in: 10
    }
  },
  10: {
    id: 10,
    name: 'Cobble Crawl',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are crawling over cobbles in a low passage.',
    longDesc: 'You are crawling over cobbles in a low passage. There is a dim light at the east end of the passage.',
    exits: {
      east: 9,
      out: 9,
      west: 11,
      in: 11,
      debris: 11
    }
  },
  11: {
    id: 11,
    name: 'Debris Room',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are in a debris room.',
    longDesc: 'You are in a debris room filled with stuff washed in from the surface. A low wide passage with cobbles becomes plugged with mud and debris here, but an awkward canyon leads upward and west. A note on the wall says "Magic word XYZZY".',
    exits: {
      east: 10,
      cobbles: 10,
      crawl: 10,
      west: 12,
      up: 12,
      canyon: 12,
      xyzzy: 3
    }
  },
  12: {
    id: 12,
    name: 'Awkward Sloping Canyon',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are in an awkward sloping east/west canyon.',
    longDesc: 'You are in an awkward sloping east/west canyon.',
    exits: {
      east: 11,
      down: 11,
      debris: 11,
      west: 13,
      up: 13
    }
  },
  13: {
    id: 13,
    name: 'Bird Chamber',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are in a splendid chamber thirty feet high.',
    longDesc: 'You are in a splendid chamber thirty feet high. The walls are frozen rivers of orange stone. An awkward canyon and a good passage exit from east and west sides of the chamber.',
    exits: {
      east: 12,
      canyon: 12,
      west: 14,
      passage: 14
    }
  },
  14: {
    id: 14,
    name: 'Small Pit Breathing Mist',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are at a small pit breathing traces of white mist.',
    longDesc: 'At your feet is a small pit breathing traces of white mist. An east passage ends here except for a small crack leading on.',
    exits: {
      east: 13,
      passage: 13,
      down: 15,
      pit: 15,
      west: 15
    }
  },
  15: {
    id: 15,
    name: 'Hall of Mists (East End)',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are at the east end of the vast Hall of Mists.',
    longDesc: 'You are at one end of a vast hall stretching forward out of sight to the west. There are openings to either side. Nearby, a wide stone staircase leads downward. The hall is filled with wisps of white mist swaying to and fro almost as if alive. A cold wind blows up the staircase.',
    exits: {
      east: 14,
      up: 14,
      west: 17,
      fissure: 17,
      down: 18,
      staircase: 18,
      south: 19
    }
  },
  17: {
    id: 17,
    name: 'East Bank of Fissure',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are on the east bank of a fissure slicing clear across the hall.',
    longDesc: 'You are on the east bank of a fissure slicing clear across the hall. The mist is quite thick here, and the fissure is too wide to jump. Deep below, a subterranean river glints.',
    exits: {
      east: 15,
      hall: 15,
      west: 27,
      bridge: 27,
      cross: 27
    }
  },
  18: {
    id: 18,
    name: 'Nugget Room',
    biome: BIOMES.UPPER_CAVE,
    isLit: false,
    shortDesc: 'You are in a low room with a crude note on the wall.',
    longDesc: 'This is a low room with a crude note on the wall. The note says: "You won\'t get it up the steps".',
    exits: {
      up: 15,
      stairs: 15,
      out: 15
    }
  },
  19: {
    id: 19,
    name: 'Hall of the Mountain King',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are in the Hall of the Mountain King.',
    longDesc: 'You are in the Hall of the Mountain King, with passages off in all directions. Enormous stone columns support a distant ceiling lost in shadows.',
    exits: {
      stairs: 15,
      up: 15,
      east: 15,
      north: 28,
      south: 29,
      west: 30,
      down: 32
    }
  },
  28: {
    id: 28,
    name: 'Low N/S Passage',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are in a low north/south passage.',
    longDesc: 'You are in a low north/south passage with a hole in the floor. Bars of pure silver glint in the corner.',
    exits: {
      south: 19,
      north: 33,
      y2: 33
    }
  },
  29: {
    id: 29,
    name: 'South Side Chamber',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are in the south side chamber of the Hall of the Mountain King.',
    longDesc: 'You are in the south side chamber of the Hall of the Mountain King. Passage leads north back to the great hall.',
    exits: {
      north: 19,
      out: 19
    }
  },
  30: {
    id: 30,
    name: 'West Side Chamber',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are in the west side chamber of the Hall of the Mountain King.',
    longDesc: 'You are in the west side chamber of the Hall of the Mountain King. Passage leads east back to the great hall.',
    exits: {
      east: 19,
      out: 19
    }
  },
  27: {
    id: 27,
    name: 'West Side of Fissure',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are on the west side of the fissure in the Hall of Mists.',
    longDesc: 'You are on the west side of the fissure in the Hall of Mists. To the east, the fissure drops into blackness.',
    exits: {
      east: 17,
      bridge: 17,
      cross: 17,
      west: 41
    }
  },
  33: {
    id: 33,
    name: 'The Y2 Cavern',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are in a large room with a large "Y2" on a rock.',
    longDesc: 'You are in a large room, with a passage to the south, a passage to the west, and a wall of broken rock to the east. There is a large "Y2" carved on a rock in the room\'s center.',
    exits: {
      south: 28,
      passage: 28,
      west: 34,
      plugh: 3,
      plover: 100
    }
  },
  41: {
    id: 41,
    name: 'West End of Hall of Mists',
    biome: BIOMES.CATHEDRAL,
    isLit: false,
    shortDesc: 'You are at the west end of Hall of Mists.',
    longDesc: 'You are at the west end of Hall of Mists. A low wide crawl continues west and another goes north. To the south is a little passage 6 feet off the floor.',
    exits: {
      east: 27,
      south: 42,
      up: 42,
      climb: 42,
      north: 40,
      west: 12
    }
  },
  // The Maze of Twisty Little Passages, All Alike (Canonical BSD Crowther & Woods)
  42: {
    id: 42,
    name: 'Twisty Little Passages (1)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1, // 3-way fork branch
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. Narrow limestone corridors branch off in confusing angles.',
    exits: { up: 41, north: 42, east: 43, south: 45, west: 46 }
  },
  43: {
    id: 43,
    name: 'Twisty Little Passages (2)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2, // 2-way fork branch (South to 44, East to 45)
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. Drips of water echo in the darkness.',
    exits: { west: 42, south: 44, east: 45 }
  },
  44: {
    id: 44,
    name: 'Twisty Little Passages (3)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. The stone walls have identical jagged contours.',
    exits: { east: 43, down: 48, south: 50, north: 47 }
  },
  45: {
    id: 45,
    name: 'Twisty Little Passages (4)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. It feels eerily identical to the passages you just left.',
    exits: { west: 42, north: 43, east: 46, south: 47 }
  },
  46: {
    id: 46,
    name: 'Dead End',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'You have reached a dead end in the limestone maze. The only way is back.',
    exits: { west: 45, out: 45 }
  },
  47: {
    id: 47,
    name: 'Dead End',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'You have reached a dead end in the limestone maze. The only way is back.',
    exits: { east: 45, out: 45 }
  },
  48: {
    id: 48,
    name: 'Dead End',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'You have reached a dead end in the limestone maze. The only way is back.',
    exits: { up: 44, out: 44 }
  },
  49: {
    id: 49,
    name: 'Twisty Little Passages (5)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2, // 2-way branch (East to 50, West to 51)
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. Subtle moisture slicks the stones underfoot.',
    exits: { east: 50, west: 51 }
  },
  50: {
    id: 50,
    name: 'Twisty Little Passages (6)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike.',
    exits: { east: 44, west: 49, down: 51, south: 52 }
  },
  51: {
    id: 51,
    name: 'Twisty Little Passages (7)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike.',
    exits: { west: 49, up: 50, east: 52, south: 53 }
  },
  52: {
    id: 52,
    name: 'Twisty Little Passages (8)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike.',
    exits: { west: 50, east: 51, south: 52, up: 53, north: 55 }
  },
  53: {
    id: 53,
    name: 'Twisty Little Passages (9)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike.',
    exits: { west: 51, north: 52, south: 54 }
  },
  54: {
    id: 54,
    name: 'Dead End',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'You have reached a dead end in the limestone maze. The only way is back.',
    exits: { west: 53, out: 53 }
  },
  55: {
    id: 55,
    name: 'Twisty Little Passages (10)',
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 1,
    isLit: false,
    shortDesc: 'You are in a maze of twisty little passages, all alike.',
    longDesc: 'You are in a maze of twisty little passages, all alike. A faint breeze brushes past.',
    exits: { west: 52, north: 55, down: 56, east: 57 }
  },
  56: {
    id: 56,
    name: "Pirate's Dead End",
    biome: BIOMES.MAZE_ALIKE,
    mazeVariant: 2,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'You are in a dead end alcove of the maze. In the corner lies the pirate\'s treasure chest!',
    exits: { up: 55, out: 55 }
  },
  57: {
    id: 57,
    name: 'Brink of Pit with Column',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are on the brink of a thirty foot pit with a massive orange column.',
    longDesc: 'You are on the brink of a thirty foot pit with a massive orange column down one wall. You could climb down here but you could not get back up. The maze continues at this level.',
    exits: { west: 55, down: 13, climb: 13, south: 58 }
  },
  58: {
    id: 58,
    name: 'Dead End',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'Dead end',
    longDesc: 'Dead end overlooking the pit.',
    exits: { east: 57, out: 57 }
  },
  100: {
    id: 100,
    name: 'Plover Room',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You\'re in Plover Room.',
    longDesc: 'You are in a small chamber carved out of the rock. A cold wind blows from an opening to the north.',
    exits: { plover: 33, north: 101 }
  },
  114: {
    id: 114,
    name: 'Pirate Treasure Chest Cave',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are in a small cave tucked far away in the labyrinth.',
    longDesc: 'You are in a secret hideaway cave lined with empty bottles and broken chests.',
    exits: { out: 42 }
  },
  115: {
    id: 115,
    name: 'Dragon Lair',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are in a massive cavern filled with sulfurous smoke.',
    longDesc: 'You are in a massive cavern filled with sulfurous smoke and ash. In the center of the cavern lies a fierce, slumbering green dragon coiled atop a magnificent Persian rug.',
    exits: { south: 116, north: 117 }
  },
  122: {
    id: 122,
    name: 'Troll Bridge',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are at the Troll Bridge spanning the chasm.',
    longDesc: 'You stand at the foot of a sturdy wooden suspension bridge stretching across a yawning subterranean abyss. A menacing stone troll blocks the bridge.',
    exits: { north: 123, south: 124 }
  },
  130: {
    id: 130,
    name: 'Barren Room',
    biome: BIOMES.DEEP_CAVERNS,
    isLit: false,
    shortDesc: 'You are in the Barren Room.',
    longDesc: 'You are in a desolate, barren stone chamber with dust and boulders. Fastened to the wall by a gleaming golden chain sits a massive cave bear.',
    exits: { west: 129, out: 129 }
  },
  140: {
    id: 140,
    name: 'The Repository',
    biome: BIOMES.ENDGAME_VAULT,
    isLit: true,
    shortDesc: 'You are in the ancient Repository.',
    longDesc: 'You are in the ancient Repository of Colossal Cave, illuminated by glowing crystalline globes. Great stone vaults surround you.',
    exits: {}
  }
};

export const OBJECTS = {
  keys: {
    id: 'keys',
    code: 1,
    name: 'Set of Keys',
    shortName: 'keys',
    initialLoc: 3, // Inside building
    isTreasure: false,
    icon: '🗝️',
    desc: 'There are some keys on the ground here.'
  },
  lamp: {
    id: 'lamp',
    code: 2,
    name: 'Brass Lantern',
    shortName: 'lamp',
    initialLoc: 3, // Inside building
    isTreasure: false,
    lit: false,
    icon: '🪔',
    desc: 'There is a shiny brass lantern nearby.'
  },
  grate: {
    id: 'grate',
    code: 3,
    name: 'Steel Grate',
    shortName: 'grate',
    initialLoc: 8, // Fixed at depression
    isFixed: true,
    locked: true,
    open: false,
    desc: 'The steel grate is locked firmly in the dirt.'
  },
  cage: {
    id: 'cage',
    code: 4,
    name: 'Wicker Cage',
    shortName: 'cage',
    initialLoc: 10, // Cobble crawl
    isTreasure: false,
    hasBird: false,
    icon: '🧺',
    desc: 'There is a small wicker cage lying on the floor.'
  },
  rod: {
    id: 'rod',
    code: 5,
    name: 'Black Rod',
    shortName: 'rod',
    initialLoc: 11, // Debris room
    isTreasure: false,
    hasStar: true,
    icon: '🪄',
    desc: 'A three-foot black rod with a rusty star on an end lies here.'
  },
  bird: {
    id: 'bird',
    code: 8,
    name: 'Little Green Bird',
    shortName: 'bird',
    initialLoc: 13, // Bird chamber
    isTreasure: false,
    inCage: false,
    icon: '🐦',
    desc: 'A cheerful little bird is singing here.'
  },
  door: {
    id: 'door',
    code: 9,
    name: 'Rusty Iron Door',
    shortName: 'door',
    initialLoc: 19,
    isFixed: true,
    oiled: false,
    desc: 'The iron door is rusted solidly shut.'
  },
  pillow: {
    id: 'pillow',
    code: 10,
    name: 'Velvet Pillow',
    shortName: 'pillow',
    initialLoc: 13,
    isTreasure: false,
    icon: '🛋️',
    desc: 'A small velvet pillow lies on the floor.'
  },
  snake: {
    id: 'snake',
    code: 11,
    name: 'Fierce Green Snake',
    shortName: 'snake',
    initialLoc: 19, // Blocking Mountain King
    isFixed: true,
    alive: true,
    icon: '🐍',
    desc: 'A huge, fierce green snake bars your way!'
  },
  fissure: {
    id: 'fissure',
    code: 12,
    name: 'Crystal Bridge / Fissure',
    shortName: 'fissure',
    initialLoc: 17,
    isFixed: true,
    bridged: false,
    desc: 'A deep fissure slices clear across the hall.'
  },
  food: {
    id: 'food',
    code: 19,
    name: 'Tasty Food',
    shortName: 'food',
    initialLoc: 3,
    isTreasure: false,
    icon: '🍞',
    desc: 'There is tasty food here.'
  },
  bottle: {
    id: 'bottle',
    code: 20,
    name: 'Small Bottle',
    shortName: 'bottle',
    initialLoc: 3,
    contents: 'water', // 'water', 'oil', 'empty'
    isTreasure: false,
    icon: '🍾',
    desc: 'A small glass bottle sits nearby.'
  },
  axe: {
    id: 'axe',
    code: 28,
    name: 'Dwarvish Axe',
    shortName: 'axe',
    initialLoc: 0, // Appears when dwarf attacks
    isTreasure: false,
    icon: '🪓',
    desc: 'A little dwarvish axe lies here.'
  },
  dragon: {
    id: 'dragon',
    code: 31,
    name: 'Fierce Green Dragon',
    shortName: 'dragon',
    initialLoc: 115,
    isFixed: true,
    alive: true,
    icon: '🐉',
    desc: 'A huge green dragon lies on the rug, breathing smoke!'
  },
  bear: {
    id: 'bear',
    code: 35,
    name: 'Cave Bear',
    shortName: 'bear',
    initialLoc: 130,
    isFixed: true,
    chained: true,
    fed: false,
    icon: '🐻',
    desc: 'A ferocious cave bear is chained to the wall.'
  },
  troll: {
    id: 'troll',
    code: 33,
    name: 'Bridge Troll',
    shortName: 'troll',
    initialLoc: 122,
    isFixed: true,
    alive: true,
    blocking: true,
    icon: '👹',
    desc: 'A menacing stone troll stands squarely on the bridge!'
  },
  // 15 Canonical Treasures (Codes 50+)
  gold_nugget: {
    id: 'gold_nugget',
    code: 50,
    name: 'Large Gold Nugget',
    shortName: 'nugget',
    initialLoc: 18, // Nugget room
    isTreasure: true,
    points: 12,
    icon: '🪙',
    desc: 'There is a large sparkling gold nugget here!'
  },
  diamonds: {
    id: 'diamonds',
    code: 51,
    name: 'Several Diamonds',
    shortName: 'diamonds',
    initialLoc: 27, // West side of fissure
    isTreasure: true,
    points: 12,
    icon: '💎',
    desc: 'There are sparkling diamonds here!'
  },
  diamond_coins: {
    id: 'diamond_coins',
    code: 54,
    name: 'Pot of Silver & Gold Coins',
    shortName: 'coins',
    initialLoc: 30,
    isTreasure: true,
    points: 12,
    icon: '💰',
    desc: 'There are many coins here!'
  },
  silver_bars: {
    id: 'silver_bars',
    code: 52,
    name: 'Bars of Silver',
    shortName: 'silver',
    initialLoc: 28,
    isTreasure: true,
    points: 12,
    icon: '🥈',
    desc: 'There are several large bars of pure silver here!'
  },
  jewelry: {
    id: 'jewelry',
    code: 51,
    name: 'Precious Jewelry',
    shortName: 'jewelry',
    initialLoc: 29,
    isTreasure: true,
    points: 12,
    icon: '💍',
    desc: 'There is precious jewelry here!'
  },
  trident: {
    id: 'trident',
    code: 55,
    name: 'Jeweled Trident',
    shortName: 'trident',
    initialLoc: 102,
    isTreasure: true,
    points: 14,
    icon: '🔱',
    desc: 'There is a magnificent jeweled trident here!'
  },
  jeweled_eggs: {
    id: 'jeweled_eggs',
    code: 53,
    name: 'Nest of Golden Eggs',
    shortName: 'eggs',
    initialLoc: 101,
    isTreasure: true,
    points: 12,
    icon: '🪺',
    desc: 'There is a large nest here, full of golden eggs!'
  },
  ming_vase: {
    id: 'ming_vase',
    code: 58,
    name: 'Ming Vase',
    shortName: 'vase',
    initialLoc: 110,
    isTreasure: true,
    isFragile: true,
    intact: true,
    points: 12,
    icon: '🏺',
    desc: 'There is a delicate, priceless Ming vase here!'
  },
  emerald_gem: {
    id: 'emerald_gem',
    code: 55,
    name: 'Flawless Emerald',
    shortName: 'emerald',
    initialLoc: 100, // Plover room
    isTreasure: true,
    points: 12,
    icon: '❇️',
    desc: 'An emerald the size of a plover\'s egg rests here!'
  },
  platinum_pyramid: {
    id: 'platinum_pyramid',
    code: 56,
    name: 'Platinum Pyramid',
    shortName: 'pyramid',
    initialLoc: 108,
    isTreasure: true,
    points: 12,
    icon: '🔺',
    desc: 'There is a platinum pyramid here, eight inches on a side!'
  },
  glittering_pearl: {
    id: 'glittering_pearl',
    code: 57,
    name: 'Glistening Pearl',
    shortName: 'pearl',
    initialLoc: 113,
    isTreasure: true,
    points: 12,
    icon: '⚪',
    desc: 'An enormous glistening pearl rests inside the shell!'
  },
  persian_rug: {
    id: 'persian_rug',
    code: 58,
    name: 'Persian Rug',
    shortName: 'rug',
    initialLoc: 115, // Under dragon
    isTreasure: true,
    points: 12,
    icon: '🧶',
    desc: 'A gorgeous Persian rug lies spread out on the floor.'
  },
  golden_spices: {
    id: 'golden_spices',
    code: 59,
    name: 'Rare Spices',
    shortName: 'spices',
    initialLoc: 125,
    isTreasure: true,
    points: 12,
    icon: '🫙',
    desc: 'There are rare and exotic spices in a stone jar here!'
  },
  golden_chain: {
    id: 'golden_chain',
    code: 60,
    name: 'Golden Chain',
    shortName: 'chain',
    initialLoc: 130, // Chained to bear
    isTreasure: true,
    points: 12,
    icon: '⛓️',
    desc: 'A solid golden chain is fastened here!'
  },
  pirate_chest: {
    id: 'pirate_chest',
    code: 61,
    name: 'Treasure Chest',
    shortName: 'chest',
    initialLoc: 114, // Pirate cave
    isTreasure: true,
    points: 14,
    icon: '📦',
    desc: 'The pirate\'s treasure chest is hidden here!'
  }
};

export const VOCABULARY = {
  // Verbs
  take: ['take', 'get', 'carry', 'pick', 'hold', 'catch', 'steal'],
  drop: ['drop', 'release', 'discard', 'leave', 'put'],
  open: ['open'],
  unlock: ['unlock', 'unlatch'],
  close: ['close', 'shut'],
  lock: ['lock'],
  light: ['light', 'on', 'ignite', 'lamp on'],
  extinguish: ['extinguish', 'off', 'darken', 'lamp off'],
  wave: ['wave', 'shake', 'brandish', 'swing'],
  attack: ['attack', 'kill', 'slay', 'fight', 'strike', 'hit'],
  throw: ['throw', 'toss', 'hurl', 'pitch'],
  feed: ['feed', 'give', 'offer'],
  pour: ['pour', 'empty', 'spill', 'water'],
  fill: ['fill', 'bottle'],
  drink: ['drink'],
  eat: ['eat', 'devour'],
  look: ['look', 'l', 'examine', 'describe'],
  inventory: ['inventory', 'inven', 'i'],
  score: ['score', 'points'],
  quit: ['quit', 'q', 'exit', 'bye'],
  undo: ['undo', 'rewind', 'backtrack'],
  help: ['help', 'hint', 'info', '?'],
  xyzzy: ['xyzzy'],
  plugh: ['plugh'],
  plover: ['plover']
};
