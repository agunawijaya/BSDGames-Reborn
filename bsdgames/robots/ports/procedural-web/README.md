# robots · procedural-web — *Pied Type*

> BSD `robots(6)` (Ken Arnold, 1980s BSD) set in wood and lead. The robots
> are cast type-metal sorts inked with a red `+`; you are a maple sort
> with a black `@`; they chase you across a compositor's ruled sheet on
> the imposing stone of a print shop at night. When they get you, the
> press prints your last position as a proof, with `AARRrrgghhhh....`
> set where you died. **Every pixel and every sound is made by code.**

[![status](https://img.shields.io/badge/status-active-brightgreen)](../../../../docs/progress.md)
[![fidelity](https://img.shields.io/badge/engine-golden--tested%20vs%20the%20C-2e7d32)](./docs/architecture.md#the-oracle)
[![assets](https://img.shields.io/badge/raster%20assets-0-blue)](./docs/decisions/002-zero-raster-assets.md)
[![license](https://img.shields.io/badge/license-MIT-blue)](../../../../LICENSE)

![The forme at night: lead robots on the ruled make-up sheet, the lamp pool round you, pencil ghosts and danger hatching](./media/02-preview.png)
*Mid-game. Pencil ghosts show where every robot steps next; cross-hatching
marks the squares a robot can reach; the lamp follows you.*

![A chain: robots meet from four sides and crash in the same turn](./media/03-chain.png)
*Collision theatre: a 26-robot chain during a `w`, in slow motion —
ink sprays on the paper, red-pencil deleatur marks, the `×26 stet!` count.*

![The Death Proof](./media/06-death-proof.png)
*The Death Proof: a proof press rolls over the forme and the sheet turns
to face you — your last turn, printed, with the epitaph at your square
exactly where `main.c` prints it.*

## Play

```sh
cd bsdgames/robots/ports/procedural-web
node scripts/serve.mjs          # or: npm run serve
# open http://localhost:8765/
```

Any static server works (browsers refuse ES modules from `file://`). No
`npm install` is needed to play; Playwright is only a dev dependency for
the screenshot and smoke scripts.

URL options: `?seed=N` (the same layout as `srand(N)` in the original C),
`&ai=coordinated|hunter`, `&w=risky` (the original `w`), `&a=1` (advance), `&t=1` (auto-teleport),
`&r=1` (real time), `&A=1` (auto-bot), `&view=classic|split`,
`&quality=high|low|lite`, `&palette=colorblind`, `&contrast=1`,
`&motion=reduce`.

## How it plays

It is the original game, rule for rule (see *Faithfulness* below): each
turn you move, then every robot takes one step straight at you. Two
robots on one square wreck each other into scrap; a robot that walks into
scrap is scrap. Clear the field, get the next one: level N has
min(10 N, 40) robots, forever.

### Keys (the original's)

| Keys | Meaning |
|---|---|
| `y k u` / `h l` / `b j n` | step (also arrows, numpad, Home/End/PgUp/PgDn, or **click a square next to you**) |
| `.` or space | stay one turn |
| `H J K L Y U B N` | run until something is in the way (Shift + arrow / numpad) |
| `>` | stay put until a robot is next to you |
| `t` | teleport to a random empty square — it may be next to a robot |
| `w` | stop moving and let the robots come until the level is clear; +1 per robot that dies while you wait. Stops by itself just before a robot can reach you (the 1984 original never stops — "Original w" in Setup) |
| `5l`, `3t`, … | a count repeats a command |
| `q` | quit (asks "Really quit?"; a quit game is not scored — as the original) |
| `^L` | redraw (no-op, kept) |

The program saves you from typos: a move is refused if a robot could
reach the square — only teleporting (and the original `w`) can kill you.

### This port's keys

| Key | Meaning |
|---|---|
| `v` | view: modern → classic → split |
| `p` | next-turn preview on/off |
| `` ` `` | hint panel |
| `\` | Override panel |
| `m` | sound on/off (starts muted) |
| `s` | speak the situation (screen readers) |
| `?` | help · `Esc` closes a panel (and cancels a count, as ESC does in the original) |

All bindings live in one table ([`src/input/keymap.js`](./src/input/keymap.js));
`tests/keymap.test.js` proves none of them shadows a game command.

## Modes

Chosen in **New** (setup), recorded with the score:

| Option | Source | What it does |
|---|---|---|
| **Classic** robots | original, default | the two-line `sign()` chase |
| **Coordinated** robots | [port-ideas](../../docs/port-ideas.md) §1, [ADR 004](./docs/decisions/004-ai-variants.md) | robots sidestep scrap when a detour costs nothing — crash them into each other instead |
| **Hunter-killer** | port-ideas §1, ADR 004 | the robot farthest from you is bound in brass and takes two steps a turn |
| `-a` advance | original | start on level 4; +600 when you clear it |
| `-t` auto-teleport | original | teleport automatically when every square is covered |
| `-r` real time | original | robots step after 3 s without a key |
| `-A` auto-bot | original (Christos Zoulas) | watch the original's bot play, quirks included |
| `-j` jump | original | don't animate runs, counts and waits |
| Original `w` | original; **off by default** since the owner's review ([ADR 005](./docs/decisions/005-wait-semantics.md)) | `w` never stops: the robots come until the level ends or you die |

## Views

- **Modern** — the forme in 3D (the pictures above).
- **Classic** — the original's 80 × 24 curses screen in green phosphor,
  character for character, cursor included.
- **Split** — both, in lock-step.

![Split view: the forme above, the original's screen below](./media/09-split.png)
*Split view. Same glyphs: once in lead, once in phosphor.*

## Cheats (two layers, as in the other showcase ports)

- **Hint panel (`` ` ``)** — a look-ahead over the robots' certain future:
  the best next key and why, the bait square (a non-photo-blue circle and
  path), and exact forecasts for `w`, `>` and `t`. Hints never change the
  game; scores keep a small ✎.
- **Override (`\`)** — invulnerable, safe teleports, freeze robots, reveal
  the next N turns, skip level, set level. Any use shows **OVERRIDE
  ACTIVE**, stamps the proof **CHEATED**, and keeps the game out of the
  high scores and replays. With every flag off the engine is the baseline
  turn for turn (`tests/override.test.js`). See [ADR 006](./docs/decisions/006-cheat-layers.md).

![Hint panel with a bait path](./media/10-hints.png)
*The hint panel: "stay — 2 robots crash within 4 turns", and a warning
that `w` would kill you in 8.*

## High scores and replays

Top 10 in `localStorage`, with the mode and flags. Every recorded game is
also a replay — the seed plus the bytes the engine read — and the viewer
rebuilds it turn by turn (play, pause, step, scrub).

## Accessibility

Colour-blind-safe inks (Okabe–Ito), high contrast, reduced motion
(follows `prefers-reduced-motion`), keyboard-only play, a screen-reader
status line (`s`), no timing pressure unless you choose `-r`.

## Faithfulness

The engine (`src/engine/`) is a function-by-function port of the original
C and is **golden-tested against it**: the unmodified upstream source is
compiled with a fake curses and scripted input (`scripts/oracle/`), and
46 recorded games — including whole auto-bot games, advance and wait
bonuses, real time and auto-teleport — match the engine event by event
and **screen by screen** (`tests/golden.test.js`). Seed N here is
`srand(N)` there. Where the canonical docs and the C disagree, the port
follows the C ([ADR 007](./docs/decisions/007-source-over-spec.md)); the
one deliberate fix is an infinite loop in the original (`99L` when the
run is blocked). The page's one default that differs from the original is
the safe `w` (owner's decision; the original `w` is in Setup).

## Requirements & running without a GPU

| Profile | When | Measured (40 robots, chain waits, particles) |
|---|---|---|
| High | a GPU | 58 fps average, p95 frame 16.7 ms (dev laptop GPU, 1600 × 900) |
| Low | chosen in Settings | shadows at 2048, no post pass |
| Lite | automatic on CPU-only WebGL (SwiftShader) | 28 fps: Lambert shading, no shadows or reflections, lower resolution |
| Classic | no WebGL | the full game in the classic view (DOM text) |

Load time: ~3–5 s with a GPU (textures and glyph geometry are generated
at load; shaders compile asynchronously so a cold D3D11 compile does not
freeze the page), ~3 s CPU-only, 0.4 s without WebGL. Web fonts come from
Google Fonts; offline the page falls back to system serif and monospace.

## Tests

```sh
npm test                        # 128 node tests: golden, rules, AI, override, replay, hints, keymap, scenarios, no-raster
node scripts/ui-smoke.mjs       # 19 browser checks; GPU=cpu and GPU=nogl for the fallbacks
node scripts/perf.mjs           # frame rate under load (GPU=cpu for SwiftShader)
npm run shots                   # README screenshots -> media/
npm run compare                 # fancy-web vs this port -> media/compare/
npm run oracle                  # re-record the golden traces (WSL/Linux + gcc + the upstream source)
```

Canonical scenarios T-01…T-14, R-01, R-02: all pass
([`tests/scenarios.test.js`](./tests/scenarios.test.js)); port-added
scenarios are in [`docs/test-scenarios.md`](./docs/test-scenarios.md).

## How it differs from `fancy-web`

[`fancy-web`](../fancy-web/) is a luminous isometric platform in a
starfield with a voxel human and yellow hover-bots (React + R3F). This
port is a different take on every axis — the robots are the `+` signs of
the original made physical; runs, counts, `-a -t -r -A -j`, the auto-bot and the
classic screen are all here; it has sound; the engine is golden-tested
against the C (both ports now default to a safe `w`; here the original
risky `w` is one option away). The full, honest comparison (where each is stronger) is in
[`docs/comparison.md`](./docs/comparison.md).

## Tech

Vanilla ES modules, zero build ([ADR 001](./docs/decisions/001-tech-stack.md)):
a DOM-free engine, vendored Three.js r186 with custom GLSL for the post
pass, runtime-canvas textures (wood grain, type metal, paper, ink, pencil)
and glyph geometry traced from a web font, Web Audio synthesis. Art
direction and the two rejected directions:
[`docs/art-direction.md`](./docs/art-direction.md), [ADR 003](./docs/decisions/003-art-direction-pied-type.md).
Architecture: [`docs/architecture.md`](./docs/architecture.md). The story
of the port: [`docs/diff-log.md`](./docs/diff-log.md).

## More screenshots

| | |
|---|---|
| ![Level 1](./media/01-start.png) *Level 1* | ![Teleport](./media/04-teleport.png) *Teleport: a proofreader's move mark* |
| ![Level 4](./media/05-crowded.png) *Level 4: 40 robots, the room dims* | ![Level change](./media/07-level.png) *Re-setting the forme: "Level 2 · 20 robots"* |
| ![Classic](./media/08-classic.png) *Classic view* | ![Override](./media/11-override.png) *Override: OVERRIDE ACTIVE* |
| ![Hunter-killer](./media/12-hunter.png) *Hunter-killer: the brass-bound elite* | ![Colour-blind](./media/13-colorblind.png) *Okabe–Ito inks* |
| ![High contrast](./media/14-contrast.png) *High contrast* | ![Replay](./media/15-replay.png) *Replay viewer* |
| ![CPU only](./media/16-cpu-lite.png) *CPU-only Lite* | ![No WebGL](./media/17-no-webgl.png) *No WebGL: classic* |

## Status, author, licence

- **Status:** Active (released 2026-09-25; live URL pending).
- **Author:** Agun Wijaya, with Claude Opus.
- **Licence:** MIT (repository default). Three.js r186 is MIT
  (`src/vendor/THREE-LICENSE`).

## Attribution

Original `robots` by Ken Arnold, with the auto-bot by Christos Zoulas —
BSD, © The Regents of the University of California. Upstream source:
<https://github.com/vattam/BSDGames/tree/master/robots>. See the root
[`ATTRIBUTION.md`](../../../../ATTRIBUTION.md). The original C is not in
this repository; the oracle compiles a local copy.
