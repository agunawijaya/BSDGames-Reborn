# BSD Arcade Hall

> The front door of BSDGames Reborn: all **43 programs** in one classic
> arcade at night. Walk the rows, step up to a lit cabinet, press Play — or
> read about the games still waiting on their dark screens, and the one kept
> under glass at the prize counter.

![The entrance: the LED scoreboard, rows of cabinets facing you, neon zone signs, a blacklight carpet](./media/01-entrance.png)
*The entrance landing. The LED scoreboard counts the collection live from the
manifest; each zone's name hangs in neon over its row.*

| | |
|---|---|
| ![A playable cabinet in the Arcade zone](./media/13-playable-cabinet-robots.png) *Playable: marquee lit, the port's own screenshots cycling on the CRT.* | ![A coming-soon cabinet](./media/15-coming-soon-cabinet-hack.png) *Coming soon: dark tube with a burn-in ghost of the 1982 screen, a note on the glass.* |
| ![bcd in a glass museum case in its row](./media/16-museum-case-bcd.png) *Not planned: a museum case in its zone's row — the program's own output on paper, the reason on a brass plaque.* | ![dm under glass at the prize counter](./media/17-not-planned-case-dm.png) *Not planned: `dm` under glass at the prize counter.* |
| ![The Hall of Fame wall](./media/19-heritage-corner.png) *The Hall of Fame: the timeline printed on fan-fold paper.* | ![The Directory](./media/22-directory.png) *The Directory: all 43, filterable, one click away — and the fallback without WebGL.* |

## Status

- **Status:** Active (v1) — design choices await the owner's review
  ([ADR-007](../docs/decisions/007-arcade-hall.md), *Proposed*)
- **Author:** Agun Wijaya (<https://github.com/agunawijaya>), implemented with Claude
- **License:** MIT (repository default); vendored Three.js and marked are MIT
  (`src/vendor/*/LICENSE*`)
- **Live URL:** *(not deployed yet)*

## Run it

Needs Node 22 (for the build scripts and tests only — the hall itself has
no build step).

```sh
cd arcade-hall
npm install          # dev tools only: Playwright, three and marked (for re-vendoring)
npm run build        # manifest + hall + canonical docs + every port → dist/
npm run serve        # http://127.0.0.1:8080/
```

`npm run build` regenerates `data/games.json`, copies the hall and the
canonical docs, copies every zero-build port and **builds the Vite ports
(`canfield`, `gomoku`, `robots/fancy-web`, `robots/fancy-web-remastered`)
into `dist/`, never into the port** — a snapshot check aborts the build if
anything under a port changes. The Vite ports need their own
`node_modules` (run `npm ci` in a port once if missing; the hall does not
install into ports). `dist/` is static, relative-path and hash-routed:
upload it to any static host, under any sub-path.

For working on the hall itself:

```sh
npm run dev          # live source: hall + zero-build ports straight from the repo
                     # (Vite ports are taken from dist/ — build once first)
npm run manifest     # regenerate data/games.json after a port lands or a doc changes
npm test             # manifest integrity, zero raster, routes/filters/layout (node:test)
npm run verify:ports # Playwright: every released port launches from the hall and returns
npm run shots        # Playwright screenshots of every stop into media/
```

Options: `?quality=high|low|lite|directory` forces a tier; the server takes
`--port N` and `--host H`.

## Controls

| Input | Action |
|---|---|
| ← → (A D) | previous / next exhibit |
| PgUp PgDn (Q E) | previous / next zone |
| Enter · click · tap | open the exhibit — Play from its panel |
| Esc | step back: panel → exhibit → zone → entrance |
| drag · wheel · swipe | look around · step closer · next/previous |
| gamepad | D-pad/stick · A open/Play · B back · LB/RB zones |
| H · / · M · ? | heritage corner · search · sound (off by default) · help |

While a port is playing, every key belongs to the port. The **◂ Hall** tab
on the left edge (or the browser's Back button) returns to the hall.

## When a new port lands

Nothing in the hall needs editing:

1. Add the port's row to `docs/progress.md` (Port Tracking) as usual.
2. `npm run manifest` — the tests fail until you do (`games.json` would be
   stale), and they fail if a released port's `index.html` is missing or a
   port folder is not in the manifest.
3. `npm run build` for a deploy.

A new port gets a cabinet, a port-selector entry, attract screenshots from
its `media/` and a tech summary sniffed from its files. A program that
changes state (coming soon → playable) moves from dark to lit on its own.

## Requirements & running without a GPU

| Machine | What happens | Measured (1440 × 900, walking the aisle) |
|---|---|---|
| Hardware GPU | High tier: bloom, 6 roaming downlights, FXAA | RTX 4060 Laptop: ~108 fps (High), ~140 (Low), ~165 (Lite) |
| Slow GPU | the first seconds are measured; High steps down to Low (< 34 fps) and Low to Lite (< 24 fps), with a note in Settings | verified by forcing High on a CPU renderer: High 10 fps → Low 18 fps → Lite |
| CPU only (SwiftShader, llvmpipe) | opens the **Directory** (instant); *Enter the hall* runs Lite at 60 % scale, rendering only when something moves | ~39 fps while moving, zero cost when still |
| No WebGL | the **Directory**; everything is reachable, ports still launch | — |
| Phone | Low tier, portrait-aware field of view, touch swipe/tap | — |

Web fonts (IBM Plex, Fraunces, Bungee, Big Shoulders Stencil, Caveat, Tilt Neon) come
from Google Fonts; offline, system fonts take their place.

## How it is built

- **Stack:** vanilla ES modules, zero build ([ADR-007](../docs/decisions/007-arcade-hall.md) D2);
  vendored Three.js r186 + GLSL; runtime Canvas; Web Audio synthesis.
- **Zero raster:** every surface, sign, marquee, plaque and sheet of paper is
  drawn at run time; the only images are the ports' own screenshots, shown on
  cabinet screens. Enforced by `tests/zero-raster.test.mjs`.
- **Data:** generated from the repository by `scripts/build-manifest.mjs`;
  nothing about a game is typed into the hall.

Docs: [architecture](./docs/architecture.md) ·
[art direction](./docs/art-direction.md) (three directions, one chosen) ·
[port triage](./docs/port-triage.md) (all 43 programs) ·
[notes](./docs/notes.md) (port problems, repo mismatches) ·
[ADR-007](../docs/decisions/007-arcade-hall.md).

## Attribution

BSDGames: the Linux/GNU-Hurd port of the NetBSD games by Joseph S. Myers,
<https://github.com/vattam/BSDGames>. Every program's original authors are
shown on its cabinet and panel, taken from the game's own docs. Each port is
the work of its author, credited in its README.
