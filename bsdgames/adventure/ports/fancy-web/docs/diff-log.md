# `diff-log.md` — Port Differences & Modernisation Log

> Feature-by-feature comparison between original BSD `adventure` (C/Fortran, 1976/1977/1993)
> and the **`fancy-web`** spiritual successor port.

---

## 1. Summary of Philosophy

In accordance with [ADR-002 Porting Philosophy](../../../../docs/decisions/002-porting-philosophy.md) and [ADR-006 Multi-Port Architecture](../../../../docs/decisions/006-multi-port-architecture.md), the `fancy-web` port is a **spiritual successor** that:
- **Preserves** 100% of the mechanical rules, data structures, puzzle logic, locations, item properties, dwarf AI, lantern clock (330 turns), and 350-point Grandmaster scoring tiers specified in [`../../docs/spec.md`](../../docs/spec.md).
- **Modernizes** the visual interface from a monochrome VT100 teletype stream into a **high-fidelity 2D Illustrated Point-and-Click Adventure** featuring dynamic canvas lighting, an interactive live Auto-Mapper with fog-of-war, visual satchel inventory, and procedural Web Audio ambient subterranean soundscapes.

---

## 2. Feature-by-Feature Diff Matrix

| Subsystem / Feature | Original BSD C (`glorkz` / `main.c`) | `fancy-web` Port | Rationale / Reference |
|---|---|---|---|
| **Visual Presentation** | Pure ASCII text scrolling sequentially on a 80×24 terminal. | High-fidelity 2D digital illustrated scenic viewport with dynamic lighting, glowing water, and fog particles. | ADR-001 (Visual Architecture) |
| **Command Input** | Strictly keyboard command line at `>` prompt (`VERB NOUN`). | **Dual-Engine:** Full keyboard terminal console + direct clickable scene hotspots, action chips (`[Take]`, `[Cross]`), and exits. | Enhanced accessibility on mobile & desktop without sacrificing classic purist typing. |
| **Cartography** | None. Players had to draw maps on graph paper. | Interactive vector Auto-Mapper node graph with **Fog of War** (reveals rooms as visited, tracks player marker and dropped breadcrumb items). | Eliminates painful blind dead-ends while preserving discovery. |
| **Maze Visualization** | Pure repeated text: *"You are in a maze of twisty little passages, all alike"*. | Pool of 6 subtly distinct limestone passage illustrations. All look eerily alike yet have minor geological differences (crevices, puddle ripples, moss). | Owner direction: authentic spelunking feeling of eerie similarity without 100% identical copy-paste. |
| **Inventory Display** | `inventory` text command listing carried nouns. | Visual Expedition Satchel grid (7 slots max per spec) + real-time Lantern Oil gauge bar. | Immediate at-a-glance telemetry of carried equipment and remaining light life. |
| **Audio** | Silent (or terminal bell `\a` on error). | Procedural Web Audio subterranean soundscape: deep cave wind drone, dripping stalactite drops, magic chime for `XYZZY`, metal clinks for gold. | Atmospheric immersion with zero external audio download weight. |
| **Object Sprites & Detection** | Text descriptions only (`There are some keys on the ground here.`). | **Dynamic Transparent PNG Overlays:** 20 canonical items rendered at precise room anchor coordinates (e.g. keys on table, lantern on shelf). Real-time state reaction: sprites automatically vanish upon `take` and appear in the satchel inventory, or reappear on the floor when `drop` is used. Interactive hover glow and click-to-pick-up. | Replicates original promise of reactive visual adventure games. |
| **Visual Gallery & Catalog** | None. | Standalone public gallery ([`gallery.html`](../gallery.html)) with 5 chronological acts: 24 background scenes and all 20 canonical items with room origin telemetry and one-click teleport links. | Pedagogical catalog committed to git for review. |
| **Save / Persistence** | Binary save file with CRC verification; self-unlinking to prevent reload cheating. | Modern `localStorage` auto-save per turn + manual save slots + export/import JSON + `undo` rewind command. | Respects modern player time while maintaining integrity. |
| **Scoring & End Game** | 350-point Woods system with 15 treasures, Wellhouse deposit, Repository blast puzzle. | Exact identical 350-point scoring formula, ranks (Novice to Grandmaster), and Repository sequence. | Strict spec compliance. |
| **Dwarf Combat & Rebirth UX** | Abrupt silent teleportation to Room 3 on death; single 1-line text message lost in teletype scroll. Random axe hit was purely mathematical. | **Interactive Multi-Outcome Combat & Elvish Rebirth Modal:** Dwarves feature a 3-tier axe outcome model (Fatal Strike ~33%, Near Miss ~33%, Clean Miss ~34%) and player retaliation (`THROW AXE`, 75% hit rate). On fatal strikes or pit plunges, an ancient Elvish Incantation modal halts execution, displaying runic inscriptions, cause of death, remaining lives count, and expedition score penalty, requiring a deliberate click on *"Awaken in Wellhouse"* to regain consciousness. | Prevents player disorientation, heightens fantasy immersion, and honors Crowther & Woods lore. |


