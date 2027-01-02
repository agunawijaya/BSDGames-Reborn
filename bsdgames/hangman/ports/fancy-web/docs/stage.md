# The stage

Three of the five rooms, the **Pirate's Hold**, the **Alchemist's Laboratory** and the **Vampire's Crypt**, play
on a full-window 3D stage.
Each miss cuts to a new picture; a solved cipher ends in the room's morning. The other two rooms are still
drawn in the page (`src/art/`), and so are these three where WebGL 2 is missing.

```mermaid
flowchart LR
  page["index.html<br/>the game and its words"] -->|gallows:start, gallows:guess| cinema["cinema.mjs<br/>opens the room, cuts on a miss"]
  cinema --> engine["engine.mjs<br/>frames, lights the air, finishes"]
  engine --> crypt["crypt.mjs + crypt-room.mjs"]
  engine --> hold["hold.mjs + hold-room.mjs"]
  engine --> lab["lab.mjs + lab-room.mjs"]
  models["models/*.pak"] -->|sculpts.mjs| engine
  sculpt["sculpt/<br/>C++ sculpting kit"] -.->|baked once| models
```

| Path | Holds |
| --- | --- |
| `src/stage/crypt.mjs`, `hold.mjs`, `lab.mjs` | The eight pictures of a room: camera, cast, light, water level, gas |
| `src/stage/crypt-room.mjs`, `hold-room.mjs`, `lab-room.mjs` | The set: vaults, coffin, candles; planks, barrels, lanterns, the flood; glassware, the coil and its streamers |
| `src/stage/count.mjs`, `werewolf.mjs`, `captain.mjs`, `doktor.mjs` | What each figure is made of |
| `src/stage/paint.mjs` | Shared shader paints; what water does to everything under it |
| `src/stage/stage.css` | The page's look while a room is on the stage |
| `vendor/three/` | three.js 0.180 with the passes and decoder used here, in one file (MIT) |
| `sculpt/` | The source of the figures |

- **One miss, one picture.** Lines are in `THEMES[room].scenes` and `.morning` in `index.html`.
- **Framing.** `f` is the lens, `n` the half-width that must stay in view; a phone steps back to keep it.
- **Gas** is part of the lit air in `engine.mjs` (`uGas`, `uGasTop`), so the window's light and the coil's shine in it.
- **Pace.** Shadows are drawn once per picture; a slow machine gets fewer pixels, not fewer frames.
- **Pause and reduced motion** stop the clock; the pictures still change.
- **A new room:** export `{ name, scenes, dress, build }` like `hold.mjs`, add it to `ROOMS` in `cinema.mjs`, and give
  its theme `scenes` and `morning` in `index.html`.

All of it is drawn by code: no raster files, no purchased art. The fonts are IM Fell English and Pirata One (OFL).
