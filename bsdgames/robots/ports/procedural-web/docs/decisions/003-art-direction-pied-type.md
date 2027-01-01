# ADR 003 — Art Direction: "Pied Type", robots set in wood and lead

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Claude Opus (the brief delegates the choice: "choose one,
  justify it, commit with conviction"), for review by Agun Wijaya
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

The brief asks for this port to be a distinct, higher-polish
reinterpretation that stands on its own next to `fancy-web` (a luminous
isometric platform in a starfield, a voxel human, yellow hover-bots with
red LEDs), and to avoid generic neon-grid or sci-fi looks. Three full
directions are written up in [`../art-direction.md`](../art-direction.md).

## Options Considered

### Option A — "Pied Type": a letterpress forme where the type walks

The field is a forme on the imposing stone: a ruled make-up sheet in an
iron chase; robots are cast type-metal sorts with a red `+`, you are a
maple sort with a black `@`, heaps are *pied type* over a star of spilt
ink; the death prints a proof.

**Pros:** the modern and classic views are literally the same glyphs;
glyph faces stay readable with 40 robots; physical materials (wood, lead,
ink, paper); no humanoid to animate; percussive sound world; the
signature moment (the Death Proof) comes straight from how `main.c`
prints its epitaph over the field.
**Cons:** less overtly "robotic" — menace must come from crowding, red
ink, light and sound rather than creature design; type reads the right
way round from above (real type is mirrored) — an artistic licence.

### Option B — "Midnight Tin": wind-up tin toys on a nursery floor

**Pros:** iconic robot silhouettes; charming and menacing; clockwork
ticking is great tension audio.
**Cons:** 40 toy silhouettes at ~25 px are hard to read from the play
camera; the player figure pulls toward character animation (the owner's
gait bar); "toys come alive" is a familiar tone.

### Option C — "Ferro": ferrofluid beads on a lab plate

**Pros:** the spikes are a diegetic next-turn preview; hypnotic.
**Cons:** drops the robot identity; liquid merges and spikes for 40 beads
are expensive and hard to read.

## Decision

**Option A — "Pied Type".** It is the only direction where the
reinterpretation *is* the original: the port's split view shows the same
`+ @ *` once in phosphor and once in lead. It keeps the canonical
"What NOT to Change" promise that the glyphs stay the visual identity,
reads cleanly at full robot count, and spends its budget on light,
material and the collision theatre instead of a walk cycle.

Commitments that follow:

- Everything visible is a physical object of the print shop, and the UI
  speaks its vocabulary (forme, sort, pie, proof, deleatur).
- Readability aids are drawn the way a compositor would mark a layout:
  graphite ghosts for the preview, cross-hatching for danger, red pencil
  for crashes and the combo count, a proofreader's move mark for teleport.
- The signature moment is the Death Proof.
- No neon, no bloom halos, no space.

## Amendment (after the first build)

The first build used maple robots on a floor of lead quads; its
screenshots read as first-aid kits on bathroom tile. The direction was
kept and sharpened: robots are **type metal**, you are **maple**, the
floor is the **ruled make-up sheet**. Details in
[`../art-direction.md`](../art-direction.md#iteration-after-the-first-build).

## Consequences

- Materials, the lamp and the raking light carry the look; they get the
  most polish time.
- Glyph relief is real geometry traced from a web-font rendering at load,
  so the type's silhouette is correct when a sort topples.
- Colour-blind, high-contrast and reduced-motion variants are defined in
  the same vocabulary (ink colours, bolder hatching, a proof without the
  roll).
