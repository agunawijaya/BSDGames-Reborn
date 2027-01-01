# AGENTS.md — `robots / procedural-web`

Port-specific instructions for AI agents and contributors. Read the
game-level [`../../AGENTS.md`](../../AGENTS.md) and the root
[`../../../../AGENTS.md`](../../../../AGENTS.md) first.

## What this port is

**"Pied Type"**: `robots(6)` set in wood and lead — a second robots port,
independent of [`../fancy-web/`](../fancy-web/), with its own engine
golden-tested against the original C and its own art direction
([ADR 003](./docs/decisions/003-art-direction-pied-type.md)). See
[`README.md`](./README.md).

## Hard rules

1. **Never edit `../fancy-web/`.** Found a bug there? Log it in
   [`docs/notes.md`](./docs/notes.md#bugs-noticed-in-fancy-web). Running
   its `dist/` for comparison screenshots (`npm run compare`) is fine.
   No imports from it.
2. **Zero raster and audio assets** ([ADR 002](./docs/decisions/002-zero-raster-assets.md)).
   No image or audio files, no loaders, no `data:image`, no CSS image
   `url()`. Runtime `<canvas>` drawing and web fonts are fine.
   `tests/no-raster.test.js` enforces it; `media/` holds documentation
   screenshots only.
3. **The engine is the original.** `src/engine/game.js` mirrors the C
   function by function (file:line comments). With every option and
   cheat at its default it must stay byte-identical to the oracle:
   `tests/golden.test.js` must stay green. Extensions go behind one guard
   each, inert at the default. Re-record traces with `npm run oracle`
   only when the scenarios change, never to "fix" a failing test.
4. **The engine has no DOM or WebGL** and runs in Node.
5. **Follow the C, not the docs, when they disagree**
   ([ADR 007](./docs/decisions/007-source-over-spec.md)); record the
   discrepancy in `docs/notes.md`.
6. **Keys.** New shortcuts go in `src/input/keymap.js` and must keep
   `tests/keymap.test.js` green (no key may shadow a game command).

## Visual guardrails

- Everything visible is a physical object of the print shop; the UI uses
  its vocabulary (forme, sort, pie, proof, deleatur, stet).
- Robots are cast **type metal** with a red `+`; you are **maple** with a
  black `@`; heaps are *pied type* over a star of spilt ink; the floor is
  the ruled make-up sheet (non-photo-blue grid). No neon, no space, no
  bloom halos.
- Readability aids are pencil: graphite ghosts and hatching (faded with
  distance from you), red pencil for crashes and the combo, non-photo
  blue for hints.
- Respect reduced motion, colour-blind and high-contrast palettes, and
  keep High / Low / Lite / Classic working (`GPU=cpu`, `GPU=nogl` in
  `scripts/ui-smoke.mjs`).

## Commands

```sh
npm test                      # node tests
node scripts/ui-smoke.mjs     # browser checks (GPU=cpu | GPU=nogl)
node scripts/perf.mjs         # frame rate under load
npm run shots                 # README screenshots -> media/
npm run compare               # fancy-web vs procedural pairs -> media/compare/
npm run oracle                # golden traces from the original C (WSL/Linux, gcc)
node scripts/serve.mjs        # play at http://localhost:8765/
node scripts/snap.mjs <dir> <scene>   # one scripted screenshot (scenes in scripts/scenes.mjs)
```

## File map

```
procedural-web/
├── index.html              shell + import map
├── src/
│   ├── engine/             DOM-free: game, auto (auto-bot), rng (glibc), screen (curses),
│   │                       hints, replay, scores, constants
│   ├── input/keymap.js     every binding
│   ├── render/             Three.js stage: renderer, forme, sorts, glyphs, textures,
│   │                       marks (pencil/ink), fx, press + proof (the Death Proof), post, clock
│   ├── ui/                 panels.js, style.css
│   ├── audio.js classic.js main.js
│   └── vendor/             three.module.js, three.core.js (r186), THREE-LICENSE
├── tests/                  node --test suites; fixtures/golden = traces from the C
├── scripts/                serve, snap, scenes, shots, compare, ui-smoke, perf,
│                           check-no-raster, oracle/ (harness.c, fake curses, capture)
├── media/                  screenshots; compare/ = fancy-web vs this port
└── docs/                   art-direction, diff-log, architecture, comparison,
                            test-scenarios, notes, decisions/
```
