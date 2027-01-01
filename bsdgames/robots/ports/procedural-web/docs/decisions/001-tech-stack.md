# ADR 001 — Tech Stack: DOM-free Engine + Vendored Three.js + GLSL, Zero Build

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner, via the port brief), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

This is the second `robots` port. The first,
[`fancy-web`](../../../fancy-web/README.md), is TypeScript + React 18 +
`@react-three/fiber` + Vite. The brief for this one asks for:

1. A **headless, fully tested, faithful engine**, free of DOM and WebGL,
   seedable and replayable, fast enough for a look-ahead hint planner.
2. An **art-director-level 3D scene** (raking light, shadows, instanced
   pieces, particles, depth of field, a press that prints a proof) at
   60 fps with 40 robots, with Low/High quality and a no-GPU fallback.
3. A **classic `+ @ *` terminal view** and a split view of both.
4. **Procedural Web Audio**, zero raster assets (ADR 002).

The stack is free under root
[ADR-006](../../../../../../docs/decisions/006-multi-port-architecture.md);
root [ADR-005](../../../../../../docs/decisions/005-target-language-and-ui-stack.md)
binds only `classic-web` ports.

## Options Considered

### Option A — Same stack as fancy-web (TypeScript + React + R3F + Vite)

**Pros:** types; React state for the HUD; drei helpers.
**Cons:** a build step and a `node_modules` runtime tree for a game whose
engine is ~800 lines; R3F's declarative scene is a poor fit for
per-frame animation of hundreds of instanced particles driven by an
event queue; and a comparison port that shares the sibling's stack says
less about the choice.
**Suitable when:** a UI-heavy app with many components.

### Option B — Raw WebGL2, everything by hand

**Pros:** smallest payload, total control (the `pom`, `rain`, `worms`
ports prove it here).
**Cons:** this scene is a lit, shadowed, instanced 3D set with a post
chain — rewriting a scene graph, shadow maps and PBR lighting teaches
nothing about `robots`.
**Suitable when:** the picture is a few full-screen shaders.

### Option C — Vanilla ES modules + vendored Three.js r186 + custom GLSL, zero build (chosen)

**Pros:** scene graph, instancing, shadow maps, PBR materials and render
targets for free; our own GLSL where it matters (the forme floor with
ink stains, hatching and pencil marks; the post chain); the same vendored
r186 files already ship in `trek/procedural-web` and `hunt/fancy-web`, so
reviewers know them; an import map keeps `import * as THREE from 'three'`
working without a bundler; tests run with `node --test`, no toolchain.
**Cons:** ~2 MB library on first load (cached after); no static types.
**Suitable when:** one person builds a real-time 3D scene that the next
person must be able to read file by file.

### Option D — Canvas 2D

**Pros:** runs everywhere.
**Cons:** no real light, shadow or depth; cannot deliver the brief.
Kept only as the idea behind the no-WebGL fallback (the classic view is
DOM text).

## Decision

**Option C.** `src/engine/` is plain JavaScript with no imports outside
itself; it runs unchanged in Node (tests, the oracle scenario generator)
and in the browser. `src/render/`, `src/ui/`, `src/audio.js` and
`src/main.js` use the vendored Three.js r186 (`src/vendor/`, MIT licence
alongside) through an import map. No bundler, no transpiler:
`node scripts/serve.mjs` and open the page.

## Consequences

- The engine is testable at hundreds of thousands of turns per second and
  golden-tested against the original C (`tests/golden.test.js`).
- One stack across the repo's recent procedural ports.
- Without WebGL the page falls back to the classic view, which is DOM text
  and plays the whole game.
- Three.js upgrades are manual (replace two files).
- Shaders compile asynchronously (`compileAsync`) so a cold D3D11 compile
  does not freeze the first frame.
