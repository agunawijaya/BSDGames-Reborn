# adventure — fancy-web

> **Colossal Cave Adventure** reimagined as a high-fidelity 2D Illustrated Point-and-Click Adventure. Explore subterranean caverns with dynamic lighting, interactive Auto-Mapper, visual satchel inventory, and ambient Web Audio soundscapes while honoring 100% of the canonical 1976/1977 Crowther & Woods 350-point spec.

- **Status:** 🟠 In Progress (Implementation Phase)
- **Tech Stack:** HTML5 Multi-Layer Canvas 2D + Web Audio API + Pure Node/Browser Engine (`src/engine/`)
- **Target Platform:** Modern Web (Desktop & Mobile, zero install, zero build step)
- **Authors:** Will Crowther & Don Woods (original Fortran), Jim Gillogly (BSD C); Modern Port by Agun Wijaya & AntiGravity
- **License:** MIT (see [`../../../../LICENSE`](../../../../LICENSE))

---

## Features

- **High-Fidelity 2D Illustrated Caverns:** Breathtaking digital paintings of cathedral limestone caverns, stalactites, glowing subterranean rivers, and crystal bridges.
- **Dynamic Lighting & Lantern Engine:** Warm flickering candlelight aura when lit; pitch blackness with warning alerts when extinguished.
- **Subtle Maze Variations:** The 22 rooms of the *Maze of Twisty Little Passages, All Alike* use a pool of 6 subtly varied limestone corridor scenes, capturing that eerie feeling of places appearing alike yet having unique geological crevices.
- **Dual Interaction Engine:** Full classic command console (`TAKE LAMP`, `XYZZY`, `NW`) alongside direct point-and-click hotspots on items and room exits.
- **Interactive Auto-Mapper:** Dynamic vector node graph with **Fog of War** that tracks your journey and marks dropped breadcrumb items.
- **100% Spec Compliance:** Strict adherence to the canonical [`../../docs/spec.md`](../../docs/spec.md) (15 treasures, 330-turn lantern battery, dwarf & pirate AI, Wellhouse deposit, Repository endgame).

## Screenshots

| 00 — Atmospheric Title Screen | 00 — Interactive How-to-Play Modal |
|---|---|
| ![Title Screen](./media/00-title-screen.png)<br/>*Atmospheric cavern entrance title screen with expediton launcher & gallery shortcut.* | ![How to Play](./media/00-how-to-play.png)<br/>*Interactive guide to point-and-click actions, inventory management, and mechanics.* |

| 01 — End of Road (Surface Start) | 02 — Debris Room (Elvish Inscription) |
|---|---|
| ![End of Road](./media/01-start.png)<br/>*Surface starting point outside the 1800s brick wellhouse building.* | ![Debris Room](./media/02-debris-room.png)<br/>*The Debris Room featuring glowing Elvish/Tengwar Ithildin runes for XYZZY.* |

| 03 — East Bank of Fissure (Crystal Bridge) |
|---|
| ![Crystal Bridge](./media/03-crystal-bridge.png)<br/>*The mystical Crystal Bridge spanning the chasm in the Hall of Mists after waving the black rod.* |

| 04 — Maze All Alike (Variant 1) | 05 — Maze All Alike (Variant 2) |
|---|---|
| ![Maze Variant 1](./media/04-maze-variant-1.png)<br/>*Variant 1: The Dripping Fissure & ripple pool (Room 42).* | ![Maze Variant 2](./media/05-maze-variant-2.png)<br/>*Variant 2: Bioluminescent cyan moss & dry scree (Room 43).* |

| 06 — Hall of the Mountain King | 07 — Dragon's Den |
|---|---|
| ![Hall of the Mountain King](./media/06-mountain-king.png)<br/>*The monumental hall guarded by the fierce emerald-green serpent (Room 19).* | ![Dragon's Den](./media/07-dragons-den.png)<br/>*The slumbering green dragon asleep upon the antique Persian rug (Room 115).* |

---

## Getting Started

### Play Locally

No build step or Node dependencies required. Simply open `index.html` in your browser:

```bash
# Optional local HTTP server:
python -m http.server 5173
```

Then visit `http://localhost:5173`.

### Running Automated Tests

```bash
node --test tests/adventure.test.js
```

---

## Documentation & Visual Tools

- [`gallery.html`](./gallery.html) — **Visual Scene Gallery & Teleport Showcase** (chronological scene cards from surface brick house to the maze)
- [`docs/diff-log.md`](./docs/diff-log.md) — Feature-by-feature diff log
- [`docs/decisions/001-tech-stack-and-visual-style.md`](./docs/decisions/001-tech-stack-and-visual-style.md) — ADR 001: Technology Stack and 2D Visual Architecture
- Canonical Game Documentation: [`../../docs/`](../../docs/)
