# Architecture — `robots / procedural-web`

How the port is put together: a DOM-free engine that is the original C
line for line, a host that feeds it keys like a terminal, and views that
turn its events into a print shop, a phosphor screen and sound.

## Modules

```mermaid
flowchart LR
    subgraph engine["src/engine (no DOM · runs in Node)"]
        game["game.js<br/>get_move · do_move · move_robots"]
        auto["auto.js<br/>the auto-bot"]
        rng["rng.js<br/>glibc rand"]
        screen["screen.js<br/>24x80 curses buffer"]
        hints["hints.js"]
        replay["replay.js"]
        scores["scores.js"]
    end
    keymap["input/keymap.js"] --> main
    main["main.js<br/>host · key queue · turn pump"] --> game
    main --> stage["render/renderer.js<br/>Stage"]
    main --> classic["classic.js"]
    main --> audio["audio.js"]
    main --> panels["ui/panels.js"]
    game --> screen
    game --> auto
    game --> rng
    panels --> hints
    panels --> replay
    panels --> scores
    stage --> sorts["sorts.js"]
    stage --> forme["forme.js"]
    stage --> marks["marks.js"]
    stage --> fx["fx.js"]
    stage --> press["press.js · proof.js"]
    stage --> post["post.js"]
```

## The engine

`src/engine/game.js` keeps the original's structure and names, with
`file:line` comments to the upstream source:

| Port function | Original |
|---|---|
| `newGame` → `initField`, `makeLevel`, `playLevelStart` | `main.c:168-176`, `init_field.c:51-123`, `make_level.c:47-94`, `play_level.c:52-66` |
| `advance(state, nextKey)` | one pass of `play_level.c:72-90`, then the bonus block `play_level.c:92-117` and `main.c`'s `Level++` / epitaph |
| `getMove` | `move.c:49-203` as a resumable state machine (`gm`: top · over · digits · query) |
| `doMove`, `eaten`, `mustTelep`, `teleport` | `move.c:242-273`, `279-296`, `210-236`, `172-186` |
| `moveRobots` | `move_robs.c:47-125` (two passes over the 40 slots) |
| `tick` | the `SIGALRM` path of `move_robs.c` in `-r` real time |
| `rndPos` | `rnd_pos.c:49-62` |
| `automove` (auto.js) | `auto.c:357-386` and helpers |

`advance()` returns `{ status, events }` for exactly one robot move (or
`blocked` when it needs a key). Events are what the views animate:

| Event | Meaning |
|---|---|
| `move`, `stay`, `teleport` | your part of the turn (`teleport.auto` for `-t`) |
| `robots` | every robot's `from → to` (`via` for the Hunter-killer), `fate` (`crash` · `scrap` · `kill`), crash groups with `onHeap`, kills, wait-bonus gain |
| `beep`, `runStop`, `countDropped`, `prompt`, `wait`, `waitStop` | feedback |
| `bonus`, `levelClear`, `level`, `gameOver`, `quit` | level and game ends |

### A turn

```mermaid
flowchart TB
    key[keydown] --> tr[keymap.translate]
    tr -->|game byte| q[host queue<br/>typeahead]
    q --> adv[advance]
    adv -->|needs a key| idle[idle · preview · hatching<br/>-r timer]
    adv -->|a turn| ev[events]
    ev --> st[Stage.playTurn<br/>walk · crash · topple]
    ev --> cl[classic screen]
    ev --> au[audio]
    st -->|levelClear| lt[levelTransition]
    st -->|gameOver| dp[Death Proof]
    st --> adv
```

The queue is flushed where the original calls `flush_in()`: at the start
of each level and after a teleport. Runs, counts and waits come back from
`advance()` as turns without reading a key; the host animates them at a
faster pace (and nearly instantly with `-j`). With two or more keys
queued, animations hurry so play keeps up with typing.

### State and determinism

The state is plain data: typed arrays for `field` and the port's `heap`
mask, the 40 robot and scrap slots (dead robots keep their `x`, which the
auto-bot reads), the curses buffer, the glibc generator's 31 words.
Everything that changes the game comes from the seed and the bytes read,
recorded in `state.log` (byte 1 = a real-time tick); that pair is the
replay format. `simClone()` makes a screenless copy for the hint planner
and the preview, which then run the *same* `moveRobots()`.

### Extensions

Each sits behind one guard that is inert at the default:
`opts.ai` (Coordinated sidestep, Hunter-killer elite in `moveRobots` and
`eaten`), `opts.safeWait` (in `getMove`), and the Override flags
(`cheats.invulnerable` in `doMove`/`moveRobots`, `safeTeleport` in
`teleport`, `freezeRobots` in `moveRobots`/`eaten`; `revealTurns` is read
by the view only). `stalled` stops waits and `>` that can no longer
change anything under a cheat. The one behaviour fix — dropping a count
whose run is blocked — triggers only where the C would loop forever.

## The oracle

```mermaid
flowchart LR
    src["upstream robots/*.c<br/>unmodified"] --> gcc
    harness["scripts/oracle/harness.c<br/>fake curses · hooks"] --> gcc["gcc under WSL<br/>make-oracle.sh"]
    gcc --> bin[robots-oracle]
    sc["scenarios.mjs<br/>seed · flags · key bytes"] --> bin
    bin --> jsonl["JSONL per event<br/>state + 24 screen rows"]
    jsonl --> gz["tests/fixtures/golden/*.jsonl.gz"]
    gz --> gt["tests/golden.test.js"]
    eng["src/engine"] --> gt
```

The harness compiles each upstream file with per-file renames
(`make_level` → `orig_make_level`, …) and wraps them to dump state after
`make_level`, after `move_robots`, at every key read, at `score()` and at
`quit()`; `getchar` reads the scenario bytes (byte 1 runs the `SIGALRM`
path), `getpid` returns the seed, `sleep`/`alarm` are no-ops. The fake
curses keeps a real 24 × 80 buffer, so the auto-bot's `winch()` sees what
it sees on a terminal. 46 scenarios: random play of every command family,
counts with ESC, runs, teleports, waits, `-a`, `-t`, `-r`, 9 whole
auto-bot games, and "smart" games whose keys come from the hint planner
(so they reach wait bonuses, the advance bonus and level 11 — the C still
decides every outcome). `count-run-hang` records that the original times
out on `99L`.

## Rendering

- **Stage** (`renderer.js`): WebGL2 via vendored Three.js r186; ACES tone
  mapping; a warm key light raking from the upper left at ~35° (shadow
  map 4096/2048), a cool window fill, a hemisphere fill, and a spot lamp
  that follows you; a PMREM environment built from a tiny procedural room
  for reflections. The camera is fitted to the forme between the top bar
  and the footer at a 64° pitch. Rendering is on demand: when nothing
  moves, nothing is drawn.
- **Set** (`forme.js`, `textures.js`): the make-up sheet, stone, iron,
  brass and wood are painted into canvases at load from seeded value
  noise (grain, rings, laid lines, foxing, casting marks, the nick).
- **Type** (`glyphs.js`, `sorts.js`): each glyph is rendered from the web
  font into a canvas, traced with marching squares, simplified (RDP),
  nested into shapes with holes, and extruded with a bevel — real relief
  that throws shadows and shows in silhouette when a sort topples. Faces
  get an ink-haze texture drawn from the same glyph. 40 robots are one
  instanced body mesh and one instanced glyph mesh; a dead robot's
  instance stays where it fell as part of the pie.
- **Pencil and ink** (`marks.js`): two canvas layers over the sheet —
  stains (splats, droplet spots; persistent per level) and marks
  (hatching, ghosts, rings, move mark, deleatur, bait), redrawn when the
  state changes or a stroke is animating.
- **FX** (`fx.js`): instanced metal flecks and ink droplets (which spot
  the paper where they land) and dust points.
- **Death** (`press.js`, `proof.js`): the proof is printed on a canvas
  with square cells (an exact impression of the forme); the laid sheet's
  back is bump-mapped with each glyph mirrored in place (the bite); the
  pull slerps the sheet to face the camera.
- **Post** (`post.js`, High only): half-float target → one pass with depth
  of field (chain slow motion only), ACES, a warm shadow lift, vignette,
  grain.
- **Clock** (`clock.js`): all animation reads one clock that screenshot
  scripts switch to manual and step, so a mid-crash frame is reproducible.

### Quality ladder

| Profile | Pixel ratio | Shadows | Post | Materials |
|---|---|---|---|---|
| High | ≤ 2 | 4096 | yes | PBR + reflections |
| Low | 1 | 2048 | no | PBR + reflections |
| Lite | 0.6 | none | no | Lambert, no environment |
| Classic | — | — | — | DOM text |

Lite is chosen automatically when the WebGL renderer is software
(SwiftShader, llvmpipe); Classic when WebGL2 is unavailable.

## Sound

`audio.js` builds a small graph on the first unmute: master → compressor;
a room-tone and drone bed; voices built from filtered noise bursts,
sines and inharmonic "metal bar" partials. Step sounds are scheduled from
the Stage's `turnStart` plan so they land on the animation; crashes fire
from the Stage's impact event.

## Tests

| Suite | What |
|---|---|
| `golden.test.js` | 45 traces from the C, event by event, screen by screen |
| `commands.test.js` | every command, every rule of spec §Rules & Invariants, scoring, the ESC and count quirks, the hang fix, invariants over 60 random games |
| `scenarios.test.js` | canonical T-01 … T-14, R-01, R-02 |
| `ai.test.js` | Classic default, Coordinated, Hunter-killer |
| `override.test.js` | each flag; all-off = baseline on every golden trace; scores exclusion |
| `replay.test.js` | seeded replays, per-turn hashes, real-time ticks, auto-bot |
| `hints.test.js` | forecasts are exact; advice is legal; speed |
| `keymap.test.js` | every original command reachable; no shortcut conflicts |
| `no-raster.test.js` | ADR 002 |

Browser: `scripts/ui-smoke.mjs` (16 checks; GPU, CPU-only, no WebGL) and
`scripts/perf.mjs`.
