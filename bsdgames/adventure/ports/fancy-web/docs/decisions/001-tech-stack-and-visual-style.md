# ADR 001: Technology Stack and 2D Illustrated Visual Architecture for `adventure` fancy-web Port

- **Status:** Accepted
- **Date:** 2026-09-19
- **Deciders:** Agun Wijaya, AntiGravity
- **Scope:** `bsdgames/adventure/ports/fancy-web/`

---

## Context

*Colossal Cave Adventure* (`adventure`) is the foundational masterpiece of interactive fiction and dungeon exploration created by Will Crowther (1975–1976) and Don Woods (1976–1977). Players navigate an intricate subterranean limestone labyrinth of ~140 rooms, solving puzzles, collecting 15 fabled treasures, managing a decaying lantern oil clock (330 turns), and dealing with wandering dwarves and a thieving pirate.

For this `fancy-web` spiritual successor port, our goal is to elevate the classic text adventure into a **high-fidelity 2D Illustrated Point-and-Click Adventure** (inspired by *Shadowgate*, *King's Quest*, and modern narrative classics), while strictly preserving 100% of the canonical rules, scoring tiers, and textual lore from [`../../docs/spec.md`](../../docs/spec.md).

We must decide on:
1. The visual rendering paradigm and asset strategy for ~140 cavern rooms.
2. The UI interaction model (point-and-click + action chips + classic command console).
3. The technology stack and runtime architecture.

---

## Options Considered

### Option 1: Full 3D Continuous Walkable World (Unity / Unreal / Three.js 3D Mesh)
- **Pros:** Continuous first-person or third-person walking exploration.
- **Cons:**
  - Extremely heavy toolchain, large download sizes, high GPU requirements.
  - Requires manually 3D modeling and texturing hundreds of meters of non-Euclidean subterranean geometry.
  - Breaks the discrete room-to-room literary charm of classic interactive fiction.

### Option 2: Pure Text Terminal Emulator (VT100 / xterm.js)
- **Pros:** 100% faithful to the 1970s mainframe teletype experience.
- **Cons:** Violates the core mandate of `fancy-web` under [ADR-006](../../../../docs/decisions/006-multi-port-architecture.md), which requires modern visual polish and rich UX. (This style belongs strictly in `classic-web`).

### Option 3: High-Fidelity 2D Illustrated Point-and-Click + Layered Asset Pipeline + Decoupled Pure Engine (Chosen)
- **Pros:**
  - **Atmospheric Visual Polish:** Cathedral-like limestone caverns, stalactites, glowing subterranean streams, and crystal bridges rendered in rich digital art.
  - **Modular Biome Architecture (~25–28 Scene Plates):** The ~140 rooms are categorized into 8 environmental biomes. Landmark rooms receive dedicated custom backgrounds, while the 22 rooms of the *Maze of Twisty Little Passages, All Alike* are rendered using a pool of 6 subtly varied limestone corridor scenes (conveying that eerie caving sensation of places looking "all alike" yet subtly distinct in rock strata, puddles, and crevices).
  - **Layered Asset Separation (Zero Style Drift):** Environmental backgrounds are cleanly separated from item and character sprites. Portable items (keys, lantern, bottle, food, treasures) and creatures (dwarves, green bird, sleeping dragon) are rendered as transparent PNG sprites, ensuring 100% visual consistency regardless of which room they occupy.
  - **Dynamic Lighting Engine:** Dynamic canvas lighting overlays (warm flickering lantern candle flame, radial aura when lit, complete vignette darkness when unlit).
  - **Dual Interaction Model:** Casual/mobile players can click objects, exits, and action chips directly on screen, while purists can type full classic commands (`TAKE LAMP`, `XYZZY`, `NW`).
  - **Decoupled Testable Engine (`src/engine/`):** Pure JavaScript/TypeScript state machine testable via native Node test runner (`node --test`).
  - **Web Audio Ambient Synthesizer:** Subterranean wind drones, dripping water echoes, and magic chimes generated procedurally with zero external audio assets.
- **Cons:** Requires managing an asset directory of ~25–28 scene plates and interactive item sprites.

---

## Decision

We choose **Option 3: High-Fidelity 2D Illustrated Point-and-Click with Layered Asset Pipeline, Standalone Multi-Layer Canvas Compositing, and Decoupled Pure Engine**.

Key architectural tenets:
1. **Visual Pipeline:** 2D Illustrated scenic viewport displaying high-resolution environment art. A dedicated 6-variant subtle pool is employed for the *All Alike* maze.
2. **Layering:** Background plate -> Dynamic Lighting Canvas -> Transparent Item/Creature Sprites -> Interactive Hover Hotspots & Tooltips -> UI HUD.
3. **Core Engine:** Pure headless engine implementing all state variables from `spec.md` (locations, inventory limit 7, battery 330, dwarf AI, scoring).
4. **Zero-Dependency Deployment:** Playable instantly in any modern browser without build friction, with automated tests passing canonical scenarios in `test-scenarios.md`.

---

## Consequences

- **Positive:**
  - Stunning visual presentation that makes *Colossal Cave Adventure* accessible and breathtaking for modern players.
  - High artistic consistency with zero style drift across the 140 rooms.
  - Preserves 100% of the original mechanics, puzzle rigor, and 350-point Grandmaster scoring.
  - Lightweight web performance, fast load times, and mobile responsiveness.
- **Negative:**
  - Scene plates and item sprites must be curated and stored in `assets/`.
