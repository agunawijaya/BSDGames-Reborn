# AGENTS.md — BSD Arcade Hall

This folder is the hall, not a game and not a port. Read the root
[`AGENTS.md`](../AGENTS.md) first; everything there applies. What is
specific to this folder:

- **Decision record:** [ADR-007](../docs/decisions/007-arcade-hall.md).
  Design docs: [`docs/architecture.md`](./docs/architecture.md),
  [`docs/art-direction.md`](./docs/art-direction.md),
  [`docs/port-triage.md`](./docs/port-triage.md), [`docs/notes.md`](./docs/notes.md).
- **Ports are read-only.** Never edit, rebuild into, or "fix" anything under
  `bsdgames/*/ports/`. A port that needs a build is built by
  `scripts/build.mjs` into `arcade-hall/dist/`. Log port problems in
  `docs/notes.md`.
- **Data is generated.** `data/games.json` comes only from
  `scripts/build-manifest.mjs`. Do not hand-edit it; change the source doc
  (or `docs/port-triage.md`) and run `npm run manifest`.
- **Zero raster for the hall's own visuals.** No image, audio or video file
  under `src/`; draw with Three.js/GLSL, runtime canvas and Web Audio. The
  only images shown are port screenshots from `bsdgames/*/ports/*/media/`.
  `npm test` enforces it.
- **No build step for the hall.** Vanilla ES modules; vendored libraries are
  refreshed with `npm run vendor`.
- **Before calling a visual change done:** `npm test`, `npm run shots`
  (look at every image), and `npm run verify:ports` against a fresh
  `npm run build`.
