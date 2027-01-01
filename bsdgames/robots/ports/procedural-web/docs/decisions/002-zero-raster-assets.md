# ADR 002 — Zero Raster Assets: Every Pixel and Every Sound Comes From Code

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner — hard rule of the port brief), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

The brief makes it a hard rule: no PNG/JPG/WebP/GIF/SVG files and no image
data-URLs; everything from Three.js/WebGL2, GLSL, procedural geometry and
noise, runtime Canvas and Web Audio synthesis. Web fonts are allowed. A
rule only means something if it is strict and checkable.

It also suits the chosen direction (ADR 003): wood grain, lead, ink and
paper are all classic procedural-texture subjects, and the glyphs on the
type are drawn from a web font at load.

## Options Considered

### Option A — Allow a few textures where procedural is hard

**Pros:** a scanned wood-grain or paper texture looks real immediately.
**Cons:** breaks the owner's hard rule. **Rejected.**

### Option B — Allow SVG "because it is code"

**Pros:** icons are easy.
**Cons:** an `.svg` file is an authored image; the line between vector
code and art asset becomes taste. **Rejected.**

### Option C — Runtime generation only; web fonts allowed (chosen)

| Source | Used for |
|---|---|
| Geometry built in code | wood-type sorts, the extruded glyph relief (traced from a font rendering at load), chase, quoins, furniture, the press cylinder, chips |
| GLSL | the forme floor (quads, seams, ink stains, hatching, pencil marks), grading, vignette, grain, depth of field |
| Procedural noise (JS and GLSL) | wood rings and grain, lead patina, stone speckle, paper fibres |
| Runtime `<canvas>` | glyph masks traced into geometry, the printed proof, the classic terminal view — drawn on load or on demand, never saved |
| Web Audio oscillators, noise buffers, filters | every sound |
| Web fonts (Google Fonts) | the type's glyphs and the UI; falls back to system serif/mono offline |

## Decision

**Option C**, enforced by `scripts/check-no-raster.mjs` and
`tests/no-raster.test.js`: no image or audio file anywhere the game loads
from, and no `TextureLoader`, `ImageLoader`, `AudioLoader`, `new Image()`,
`new Audio()`, image/audio data-URL, `<img>` or CSS `url(…png)` in our
code. `media/` (documentation screenshots) is skipped — the game never
loads it.

## Consequences

- The whole port is text; it diffs and reviews like code.
- Load time pays for generating textures (tens of milliseconds on a
  laptop), cached for the session.
- Screenshots of the port are output, not input, and live in `media/`.
