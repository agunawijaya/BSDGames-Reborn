# Arcade Hall — architecture

How the hall is put together: where its data comes from, how a visitor
moves through it, how it stays fast, and how it plays a port without
touching it. Decisions and their alternatives are in
[ADR-007](../../docs/decisions/007-arcade-hall.md); the look is in
[`art-direction.md`](./art-direction.md).

---

## 1. The pieces

```mermaid
flowchart LR
  subgraph repo["Repository (read-only for the hall)"]
    cat["docs/catalog.md"]
    prog["docs/progress.md"]
    her["docs/heritage.md · timeline.md"]
    games["bsdgames/GAME/<br/>README · about.md · decisions · media/*.txt"]
    ports["bsdgames/GAME/ports/PORT/"]
  end
  tri["arcade-hall/docs/port-triage.md"]
  gen["scripts/build-manifest.mjs"]
  json["data/games.json"]
  cat --> gen
  prog --> gen
  her --> gen
  games --> gen
  ports --> gen
  tri --> gen
  gen --> json
  json --> app["index.html + src/<br/>(vanilla ES modules)"]
  build["scripts/build.mjs"] --> dist["dist/<br/>static site"]
  json --> build
  ports --> build
  app --> build
```

| Folder | What lives there |
|---|---|
| `index.html` | The page shell: top bar, the two views, the panel, reader and play overlay, the import map. |
| `src/main.js` | Boot, routing, which view to show, the glue between DOM and the 3D hall. |
| `src/router.js` | Hash routes (deep links). |
| `src/data.js` | Loads `games.json`, derives zones, labels, search text and filters. |
| `src/zones.js` | One colour per catalog category. |
| `src/quality.js` | GPU probe and the High → Low → Lite → Directory ladder. |
| `src/ui/` | The Directory, detail panel, Markdown reader, play overlay, top-bar chrome. |
| `src/hall/` | The 3D hall: layout, room, atmosphere, exhibits, marquees, screens, signs, heritage corner, camera. |
| `src/audio/` | Web Audio synthesis (no samples). |
| `src/vendor/` | Three.js r186 (+ a few addons) and `marked`, copied by `npm run vendor`. |
| `scripts/` | Manifest generator, builder, Vite helper, server, screenshots, launch verifier, vendoring. |
| `tests/` | Manifest integrity, zero raster, routes/filters/layout. |

## 2. Data: generated, never typed in

`scripts/build-manifest.mjs` is the only source of `data/games.json`. For
each of the 43 programs it records the name, category, one-line
description, multiplayer mode (from `catalog.md`'s 🌐/👥 markers), year and
original authors (README header, then `about.md` bullets/tables/prose —
with the source of each field kept in `creditSources`), canonical status,
owner and complexity (from `progress.md`), the triage outcome and its
one-line reason (from `port-triage.md`), game-level skip ADRs, the
original binary's text captures, and every port.

Per port: slug, working title (README H1 italic, else the page `<title>`
minus noise), status/owner/live URL (from `progress.md`'s Port Tracking),
tech summary (sniffed from `package.json`, the import map and the runtime
sources: React, Three.js, raw WebGL2, Canvas 2D, SVG, Web Audio, Vite or
zero build, zero raster), entry point, whether a build is needed, the
screenshots in `media/`, and a *hero* screenshot for attract mode (the
first one that is not a menu, help page or fallback mode).

The state of a program follows one rule:

```mermaid
flowchart TD
  a{"a released port<br/>with an index.html?"} -->|yes| P["playable"]
  a -->|no| b{"a game-level skip ADR,<br/>or triage NOT PLANNED?"}
  b -->|yes| N["not planned<br/>(confirmed if by ADR)"]
  b -->|no| c{"triage BUNDLE?"}
  c -->|yes| B["coming soon · bundle<br/>(proposed until confirmed)"]
  c -->|no| C["coming soon"]
```

Output is deterministic (no timestamps). `tests/manifest.test.mjs`
regenerates it and fails if the file on disk is stale, if a released port's
entry point is missing, or if a port folder exists that the manifest
missed — each computed independently of the generator's own checks.

## 3. Routes

| Hash | What happens |
|---|---|
| `#/` | The entrance (or the Directory on a device that starts there). |
| `#/hall` · `#/zone/<category-id>` | The 3D hall at the entrance / at a zone. |
| `#/directory?q=&state=&cat=&mp=&style=` | The Directory with its filters in the URL. |
| `#/game/<name>` · `#/game/<name>/<port>` | The detail panel; in the hall the camera flies to the exhibit and, if a port is named, its screenshots play on the screen. |
| `#/play/<name>/<port>` | The port, full window. |
| `#/read/<repo-path>.md` | A canonical doc, README or ADR in the reader. |
| `#/heritage` | The BSDGames story (and, in the hall, the operator's console). |

Moving between exhibits with the keyboard updates the hash with
`replaceState` (no history spam); opening a panel, a doc or a port pushes a
history entry, so Escape and the browser's Back both step back.

## 4. The 3D hall

```mermaid
flowchart TB
  L["layout.js<br/>rows · exhibits · camera stops"] --> R["room.js<br/>carpet · walls · ceiling · landing and steps"]
  L --> A["atmosphere.js<br/>downlights · light pools · roaming lights"]
  L --> E["cabinets.js<br/>upright · cocktail table · counter case"]
  E --> M["marquee.js<br/>43 procedural motifs + type"]
  E --> S["screens.js<br/>CRT shader · attract · burn-in"]
  L --> G["signs.js<br/>neon zone signs · LED scoreboard"]
  L --> H["heritage.js<br/>Hall of Fame wall · prize counter"]
  C["camera.js<br/>guided rig"] --> X["hall.js<br/>renderer · tiers · input · loop"]
  R --> X
  A --> X
  E --> X
  G --> X
  H --> X
```

- **Layout** (`layout.js`) is pure: rows of cabinets stand across the room,
  5 m apart, all facing the entrance, with a central aisle; zones fill
  half-rows in catalog order (left half, right half, next row). Administration
  (dm) is a glass section of the prize counter at the back; the Hall of Fame
  wall is behind it. Every exhibit gets a transform and a camera *stop*; within
  a half-row exhibits are ordered left to right as seen on screen.
  `tests/hall-logic.test.mjs` checks that all 43 exhibits sit inside the room
  with a stop in front of them, that **no exhibit's body** (its footprint, not
  its centre) touches another exhibit, the landing or the counter, and that
  **→ moves right on screen** in every zone. Both checks were added after the
  owner found cabinets inside racks and a reversed arrow key in the first
  version.
- **Exhibits** have forms for the states: an upright cabinet (extruded side
  profile in black laminate, side art and T-moulding in the zone's colour, CRT,
  marquee, joystick deck, coin door) — lit when playable, dark with a paper
  "Coming soon" note when not; a glass museum case in the zone's row for
  NOT PLANNED (the program's own output from its `media/*.txt` capture
  printed inside, a brass plaque with the reason; `dm` sits in a glass
  section of the prize counter); a cocktail table cabinet for a bundle, an
  outcome not in use since 2026-09-26.
- **Screens** use one CRT shader: barrel distortion, scanlines, an aperture
  mask, a slow roll bar, vignette and a glass sheen. Powered screens show the
  port's hero screenshot; the focused cabinet crossfades through the port's
  screenshots; unpowered screens hold a faint burn-in of the original
  binary's text capture.
- **Camera** (`camera.js`): stops, not free flight. A move routes through the
  central aisle on a centripetal Catmull-Rom curve (never through a row) with eased
  timing; drag looks around, the wheel steps in and out; both reset at the
  next stop. Reduced motion cuts with a short fade instead of flying.

### Input

| Input | Action |
|---|---|
| ← → / A D | previous / next exhibit — always left / right on screen (with the panel open, the panel follows) |
| PgUp PgDn / Q E | previous / next zone |
| ↑ W · ↓ S | walk in (entrance → zone → exhibit → open) · walk out |
| Enter / Space · click · tap | open the exhibit's panel |
| Esc | panel → exhibit → zone → entrance |
| drag · wheel · swipe | look around · step in/out · next/previous |
| Gamepad | D-pad/stick move · A open (Play when the panel is open) · B back · LB/RB zones |
| H · / · M · ? | heritage · search · sound · help |

## 5. Performance

| Tier | Bloom | Point lights | Anti-aliasing | Pixel ratio | Loop |
|---|---|---|---|---|---|
| High | full res | 6 roaming downlights | FXAA | ≤ 1.5 | continuous |
| Low | ½ res | 3 roaming downlights | — | 1 | continuous |
| Lite | — (direct render) | 0 (light pools and emissives only) | MSAA | 0.85 (0.6 on a software renderer) | on demand |
| Directory | no WebGL | | | | |

- **Roaming lights.** A fixed pool of point lights is re-assigned every
  eight frames to the downlights nearest the camera, so the light count — and the
  compiled shaders — never change.
- **One live screen.** Only the focused cabinet animates its screen; every
  other screen is a still texture. No port runs inside the hall; *play*
  replaces the hall (which stops its loop) with the port.
- **Lazy images.** Screenshot textures load two at a time; the attract loop
  loads the next image only when it is due.
- **Start-up.** Web fonts get 2.5 s at most; shaders compile with
  `compileAsync` (parallel compile where the driver allows).
- **Auto step-down.** The first 3-second windows are measured; below 34 fps
  on High the hall drops to Low, below 24 fps on Low to Lite, and says so
  (Settings shows why). It never drops to the Directory by itself.
- **Measured** (1440 × 900, Chromium, walking the aisle): RTX 4060 Laptop —
  High ~108 fps, Low ~140 fps, Lite ~165 fps; CPU only (SwiftShader) — Lite
  ~39 fps while moving, zero cost when still. A software renderer opens the
  Directory first.

## 6. Playing a port

```mermaid
sequenceDiagram
  participant V as Visitor
  participant H as Hall
  participant F as iframe (the port)
  V->>H: Play robots · procedural-web
  H->>H: stop render loop, suspend audio
  H->>F: src = bsdgames/robots/ports/procedural-web/
  F-->>H: load
  H->>F: focus() — the port owns the keyboard
  V->>F: plays (every key goes to the port)
  V->>H: ◂ Hall tab, or browser Back
  H->>F: src = about:blank, remove (loops, WebGL, audio torn down)
  H->>H: resume loop, back on the robots panel
```

The frame is same-origin, full window, with `allow="fullscreen; autoplay;
gamepad"`. The hall never listens for keys inside it. The way back is a slim
tab on the left edge at mid-height (the one place ports rarely put UI) plus
the history entry; an *Open standalone* link opens the port on its own.

## 7. Serving and building

The output mirrors the repository, so any relative path inside a port
keeps working:

```
dist/
├── index.html · src/ · data/games.json          the hall
├── bsdgames/<game>/ports/<port>/                 each port (copied, or built by Vite)
├── bsdgames/<game>/README.md · docs/*.md · media/*.txt
├── docs/heritage.md · timeline.md · decisions/   root docs
└── arcade-hall/docs/*.md                         the hall's own docs
```

- **Zero-build ports** are copied without their dev folders (`node_modules`,
  `tests`, `scripts`, `docs`, …).
- **Vite ports** are built by `scripts/vite-build-port.mjs` with the port's
  own `vite.config.ts` (imported through Node's type stripping, so no temp
  file is written next to it), `base: './'`, the output in `dist/` and the
  cache in the OS temp folder. `build.mjs` snapshots each port's files
  before and after and aborts if anything changed.
- **`npm run dev`** serves the hall source and zero-build ports straight
  from the repository and the Vite ports from `dist/` (build them once).

## 8. Accessibility

- The canvas is `aria-hidden`; a visually hidden list mirrors the hall — all
  11 zones and all 43 exhibits as links with their state and description.
  Moving through the hall announces the zone or exhibit in a polite live
  region.
- Every control is a real button or link with a label; focus is visible;
  the panel and reader take focus when opened and give it back on close.
- `prefers-reduced-motion` (or Settings → Motion) cuts camera flights, stops
  the lamp panels, dust and attract crossfades; `prefers-contrast`, Settings
  → Contrast and forced-colours mode raise contrast (forced colours opens
  the Directory first).
- The Markdown reader shows the original binaries' screens as text
  (`media/*.txt`), which screen readers can read.

## 9. Zero raster

`tests/zero-raster.test.mjs` fails if `index.html` or anything under `src/`
contains a raster, audio or video file, an embedded raster/audio data URI,
a quoted path to such a file, or an SVG `<image>`; and it checks that every
image the manifest can hand the renderer is a port screenshot from
`bsdgames/*/ports/*/media/`. Surfaces, signage, marquees, plaques and paper
are painted at run time on canvases or in shaders; sound is synthesised.
