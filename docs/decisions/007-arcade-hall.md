# ADR-007: BSD Arcade Hall — the public front door

- **Status:** Proposed (2026-09-25) — commissioned by the owner; the design
  choices below await the owner's review. **Revised 2026-09-26:** D3 is now
  the owner's choice (see *Revision note*).
- **Date:** 2026-09-25 (revised 2026-09-26)
- **Deciders:** Agun Wijaya (repo owner); drafted by Claude
- **Scope:** Root. Adds one root-level folder, `arcade-hall/`. Changes no
  game, no port, no existing ADR.

## Revision note (2026-09-26)

The first build used *Night Shift* (a university machine room turned
arcade), a direction the drafting agent picked on its own. The owner
reviewed it and rejected it as chaotic and ugly, and found two defects:
cabinets intersecting the equipment racks, and → moving the view to the
left in half of the bays. Both defects were real and are fixed and now
covered by tests (exhibit footprints against obstacles; → moves right on
screen in every zone). The owner then chose **Classic Arcade** from three
options (tidy classic arcade, simplified machine room, gallery) and kept
fly-to-each-cabinet navigation. D3 below records that choice; the original
analysis is kept for the record. The lesson for later work: an aesthetic
direction is the owner's decision — propose options, do not pick one.

## Context

By September 2026 the repository holds 43 program folders, 20 ports across
18 games (19 of them 🟢 Released), and a mix of stacks: zero-build vanilla
ES modules (most ports), Vite + React + TypeScript builds (`canfield`,
`gomoku`, and two of the three `robots` ports), raw WebGL2, vendored
Three.js, Canvas 2D and SVG. Each port is a standalone web page. There is
no single place where a visitor can see what exists, play what is ready,
learn what is coming, or understand why a program will never be ported.

The owner asked (2026-09-25) for **"BSD Arcade Hall"** — the public front
door of BSDGames Reborn: one place that presents all 43 programs, with
released ports playable from it, placeholders for unported games, and a
place for programs that will not be ported, with the reason stated.

Constraints set by the owner:

1. **Ports are read-only.** Nothing under `bsdgames/*/ports/` may be
   edited, rebuilt in place or "fixed". A port that needs a build is built
   by the hall into the hall's own output.
2. **Data is generated, not hardcoded.** A generator scans the repo; the
   hall updates by re-running it. A test fails if a released port's entry
   point is missing or a port folder is missed.
3. **Zero raster for the hall's own visuals**, enforced by a test. Port
   screenshots may appear on cabinet screens as content.
4. **Three presentations**: playable, coming soon, not planned.
5. **A 2D Directory** always one click away, and the automatic fallback.
6. **Vanilla ES modules, zero build for the hall** unless justified.

Two earlier decisions touch this one:

- [ADR-006](./006-multi-port-architecture.md) cites an owner directive of
  2026-09-17 — *"standalone deploy per port + no aggregated hub"*. The hall
  is an aggregated front door, so this ADR must say how the two coexist.
  It does so by keeping every port **standalone**: the hall reads ports,
  never changes them, never becomes their build system of record, and
  links each port's standalone page. A port that is deployed on its own
  keeps working exactly as before; the hall is additive. The owner's 2026-09-25
  request is read as relaxing the "no hub" note for a *presentation layer*
  only, not for coupling ports together.
- [ADR-005](./005-target-language-and-ui-stack.md) forbids iframe-based
  rendering tricks — for `classic-web` ports and `@bsdgames/shared`, whose
  forward-compatibility target is Capacitor/WKWebView. The hall is neither
  a port nor a shared package and has no app-store target, so that rule
  does not bind it; the play-flow decision below still weighs it.

The full visual reasoning lives in
[`arcade-hall/docs/art-direction.md`](../../arcade-hall/docs/art-direction.md);
the per-program triage in
[`arcade-hall/docs/port-triage.md`](../../arcade-hall/docs/port-triage.md).

## Options Considered

The hall bundles several decisions. Each is analysed separately.

### D1 — Where the hall lives

**Option A — root-level `arcade-hall/`.** A sibling of `bsdgames/`,
`docs/` and (planned) `shared/`.
*Pros:* matches ADR-001's flat monorepo: top-level folders are either the
43 programs (`bsdgames/`), meta-documentation (`docs/`) or cross-cutting
infrastructure (`shared/`); the hall is the third kind. One folder to
read, test and delete. *Cons:* one more top-level entry.

**Option B — `docs/arcade-hall/` (GitHub Pages' docs folder).**
*Pros:* Pages can serve `docs/` directly. *Cons:* `docs/` is prose by
ADR-001; mixing an application into it breaks that. The hall needs a build
step for Vite ports anyway, so Pages-from-`docs/` buys nothing.

**Option C — `bsdgames/arcade-hall/` or a pseudo-port.** *Cons:* ADR-001
reserves `bsdgames/` for the 43 programs and ADR-006 reserves `ports/` for
implementations of one game. Rejected outright.

**Option D — a separate repository.** *Pros:* zero coupling. *Cons:* the
generator must scan this repo; two repos drift; ADR-006 rejected
federation for the same reasons.

### D2 — The hall's own stack

**Option A — vanilla ES modules + vendored Three.js r186, zero build.**
*Pros:* the same stack as the showcase ports (`hunt`, `sail`, `battlestar`,
`trek/procedural-web`, `robots/procedural-web`); no toolchain to break;
view-source readable, in line with the "teach" pillar; WebGL2 + GLSL for
the zero-raster art. *Cons:* no type checking; Three.js is ~2 MB of
vendored files (compressed ~450 KB).

**Option B — Vite + TypeScript + Three.js.** *Pros:* types, bundling, tree
shaking. *Cons:* a build for the hall itself, against the owner's default,
for a codebase of a few thousand lines.

**Option C — React + React Three Fiber** (as `robots/fancy-web`). *Pros:*
declarative scene. *Cons:* a build, a runtime framework for what is mostly
one scene and a few panels, heavier on CPU-only machines.

**Option D — 2D only (DOM/SVG).** *Pros:* cheapest, fully accessible.
*Cons:* fails the brief's 3D hall. It survives as the Directory (D4).

### D3 — Art direction

First round (2026-09-25): three written directions — *Night Shift* (a
university machine room that became an arcade), *Glass Teletype Gallery* (a
museum at night), *Phosphor Boulevard* (a covered neon street).

Second round (2026-09-26, after the owner rejected *Night Shift*), put to
the owner as a choice:

**Option A — Classic Arcade (tidy).** A 1980s game centre at night: straight
rows of upright cabinets across the room, a blacklight carpet, a few neon
signs; the room itself neutral and dark so the cabinets are the colour.
*Pros:* what "Arcade Hall" promises; very little besides the exhibits, so it
reads fast; cheap to render (no mirror, no haze). *Cons:* a familiar
container — its identity has to come from the cabinets and the BSD content.

**Option B — Night Shift, simplified.** Keep the machine room, drop the racks
between bays, one sign per zone, calmer light. *Pros:* keeps the heritage
angle. *Cons:* the container the owner had just rejected.

**Option C — Gallery at night.** Spotlit plinths, wall text. *Pros:* calmest,
most legible. *Cons:* does not feel like an arcade.

See [`arcade-hall/docs/art-direction.md`](../../arcade-hall/docs/art-direction.md).

### D4 — 3D hall and 2D Directory

**Option A — 3D hall only.** Fails without WebGL and on weak devices.
**Option B — 2D only.** Fails the brief.
**Option C — 3D hall + 2D Directory sharing one data model and one detail
panel**, the Directory being one click away and the automatic fallback
(no WebGL, a software renderer, forced colours, or a device that measures
too slow). The same URL fragments work in both.

### D5 — Playing a port: iframe overlay, navigation, or new tab

**Option A — navigate the tab to the port's page.** *Pros:* the port runs
exactly as standalone. *Cons:* the only way back is the browser's Back
button (ports cannot be edited to add one); the hall reloads from scratch
on return, re-compiling shaders.

**Option B — a full-window same-origin iframe over the paused hall**, with
a fixed "Back to hall" control, a history entry so the browser's Back also
returns, and an "Open standalone" link. *Pros:* a clear way back without
touching ports; the hall keeps its state; focus is moved into the frame so
each port's own keyboard controls work; `allow="fullscreen; gamepad;
autoplay"` keeps fullscreen, pads and audio working. *Cons:* two documents
in memory while playing (mitigated: the hall stops rendering and suspends
audio while a port runs, and the frame is destroyed on return); a port
that grabs Escape keeps it (by design the hall never steals keys).

**Option C — open a new tab.** *Cons:* not "full-window with a clear way
back"; tabs pile up.

### D6 — Live previews

**Option A — run the real port inside the focused cabinet.** *Cons:* a
second WebGL context, a second game loop and a second audio graph per
preview; ports were not written to be embedded small; cannot be tuned
without editing them.

**Option B — attract mode from each port's own screenshots, focused
cabinet only.** A CRT shader crossfades the port's `media/` images on the
focused cabinet; every other playable cabinet holds one still frame
loaded lazily when its zone is near. *Pros:* one texture upload at a time,
no foreign code running, faithful to what the port looks like. *Cons:*
not live; ports without screenshots (currently `atc`, `hangman`,
`trek/fancy-web`) fall back to the original binary's text capture.

**Option C — recorded video loops.** *Cons:* raster/video assets that do
not exist and would have to be produced and stored.

### D7 — Data

**Option A — a generator** (`arcade-hall/scripts/build-manifest.mjs`)
that reads `catalog.md`, `progress.md`, each game's README/about.md,
game-level ADRs, `media/*.txt`, every port folder and the triage doc, and
writes a deterministic `data/games.json`; tests regenerate and compare.
**Option B — a hand-maintained JSON.** Drifts the day a port lands.
**Option C — scan at run time in the browser.** Static hosting cannot list
directories.

### D8 — Serving and building

**Option A — mirror the repository's paths in the output.** The hall sits
at the root; each port is served at `bsdgames/<game>/ports/<port>/`
exactly as in the repo, so any relative path inside a port keeps working.
Zero-build ports are copied (runtime files only); Vite ports are built by
the hall's build script with the port's own `vite.config.ts` (loaded
without writing anything into the port) into the hall's output with a
relative base. A small Node server serves the output; a `--dev` mode
serves the hall source and zero-build ports straight from the repo.
**Option B — link to each port's own dev server.** Several servers, ports
and processes; not deployable. **Option C — require each Vite port's
checked-in `dist/`.** It is gitignored and may be stale or built with an
absolute base.

## Decision

- **D1 → A.** `arcade-hall/` at the root, beside `bsdgames/` and `docs/`.
- **D2 → A.** Vanilla ES modules and vendored Three.js r186 with a few
  addons (bloom, output, rounded boxes); `marked` vendored for Markdown.
  No build step for the hall. Node is needed only for the generator, the
  builder for Vite ports, the server and the tests.
- **D3 → Classic Arcade (owner's choice, 2026-09-26).** Rows of cabinets
  facing the entrance, a central aisle, a blacklight carpet, neutral dark
  room; colour only from the cabinets and a few neon signs. Playable = lit
  upright; coming soon = dark upright with a burn-in ghost and a paper note;
  not planned = a glass museum case in its zone's row with the program's own
  output inside (dm: a glass section of the prize counter); a bundle, if the
  outcome is ever used again, = a cocktail table. (*Night Shift*, the first choice, was the drafting agent's
  and was rejected — see the revision note.)
- **D4 → C.** 3D hall plus a 2D Directory with one data model and one
  detail panel. Quality ladder **High → Low → Lite → Directory**:
  High = full-resolution bloom, 6 roaming downlights, FXAA;
  Low = half-resolution bloom, 3 roaming lights;
  Lite = no post-processing, simple materials, render on demand, low
  pixel ratio; Directory = no WebGL at all. A software renderer
  (SwiftShader, llvmpipe) or forced colours opens the Directory first with
  a button to enter the hall in Lite; a slow first few seconds step the
  tier down automatically; `?quality=` overrides; the choice is remembered
  per device.
- **D5 → B.** Same-origin full-window iframe with a Back control, a
  history entry and an "Open standalone" link; the hall pauses rendering
  and audio while a port runs and destroys the frame on return.
- **D6 → B.** No live previews. Attract mode from port screenshots on the
  focused cabinet only; still frames elsewhere, loaded lazily per zone.
- **D7 → A.** Generated manifest, deterministic output, tests for the two
  owner-specified failures plus freshness, counts and path resolution.
- **D8 → A.** Repo-mirroring output in `arcade-hall/dist/` (gitignored by
  the root `dist/` rule): `npm run build` builds and copies everything;
  `npm run serve` serves it; `npm run dev` serves the live source. The
  output is static and relative-path only, so it can be deployed under any
  sub-path (e.g. GitHub Pages).

Triage outcomes (PORT / PORTED / BUNDLE / NOT PLANNED) are recorded in
`arcade-hall/docs/port-triage.md`. `dm` is NOT PLANNED by its own
[ADR dm-001](../../bsdgames/dm/docs/decisions/dm-001-skip-port.md); on
2026-09-26 the owner decided that sixteen more programs will not be ported
and belong in the hall as museum pieces (arithmetic, banner, bcd, caesar,
countmail, factor, fortune, morse, number, pig, ppt, primes, quiz, random,
wargames, wtf), and marked `tetris` Released. The agent's earlier BUNDLE
proposals (a *Terminal Toybox*) are superseded; no proposals remain open.
Any future unconfirmed outcome is shown as *(proposed)*.

## Consequences

### Positive

- One URL presents all 43 programs; every released port is one click
  from the entrance and one click back.
- Ports stay standalone and untouched; the hall is deletable without
  side effects.
- Landing a new port needs no hall change: add its `progress.md` row,
  re-run `npm run manifest` (tests fail until you do).
- The generator doubles as a consistency audit of the repo (it reports
  `progress.md` mismatches, released ports without screenshots, stale
  triage rows).
- The hall is a showcase of the same zero-raster craft several ports use.

### Negative / Risks

- **Two documents while playing** (hall + port). Mitigated by pausing
  and disposing; still more memory than a port alone.
- **Heuristic credit extraction.** Game docs format authors and years in
  several ways; the generator uses ranked patterns and records the source
  of each field. A test requires a year and a credit line for every
  program, so a regression is visible.
- **Vendored libraries** must be refreshed by hand (`npm run vendor`).
- **Build time** grows with each Vite port (the four today build in well
  under a minute).
- **Per-game marquee motifs are hand-authored code.** A new game gets its
  category's motif until someone draws one.
- **ADR-006's "no aggregated hub" note** is relaxed for presentation; if
  the owner reads it more strictly, the hall can be reduced to the
  Directory linking to standalone ports.

### Follow-on Work

- A deploy target and live URLs (the manifest already carries each port's
  live URL once `progress.md` has one).
- *(Done 2026-09-26, with the owner's permission: game-level skip ADRs for
  the sixteen NOT PLANNED programs, their `progress.md` rows and READMEs,
  and screenshots for `atc`, `hangman`, `trek/fancy-web` and `tetris`,
  embedded in those ports' READMEs. See `arcade-hall/docs/notes.md` §10.)*

## References

- [ADR-001 — Flat monorepo](./001-monorepo-flat-structure.md) — top-level layout.
- [ADR-002 — Porting philosophy](./002-porting-philosophy.md).
- [ADR-005 — Reference stack](./005-target-language-and-ui-stack.md) — iframe rule and its scope.
- [ADR-006 — Multi-port architecture](./006-multi-port-architecture.md) — standalone ports, "no aggregated hub".
- [ADR dm-001](../../bsdgames/dm/docs/decisions/dm-001-skip-port.md) — the one confirmed NOT PLANNED.
- [`arcade-hall/docs/art-direction.md`](../../arcade-hall/docs/art-direction.md),
  [`port-triage.md`](../../arcade-hall/docs/port-triage.md),
  [`architecture.md`](../../arcade-hall/docs/architecture.md).
