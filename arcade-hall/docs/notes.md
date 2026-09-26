# Arcade Hall — working notes

> Observations made while building the hall (2026-09-25). Ports are
> **read-only** for the hall (ADR-007): nothing below was changed in any
> port or in any canonical doc — it is recorded here for the owner and the
> port authors. The only exceptions were made on the owner's instruction on
> 2026-09-26 and are listed in §10. Regenerate the machine-checked part with
> `npm run manifest` (the generator prints every diagnostic).

---

## 1. Launch check — every released port, from the hall and back

`npm run verify:ports` (against `dist/`, Chromium, RTX 4060 Laptop,
2026-09-26): **20 / 20 released ports launch from the hall, render, receive
keyboard focus, and return to the hall** through the hall's Back tab; the
browser's Back button also returns (checked on `pom`). **No port failed to
launch.**

| Port | How the hall serves it | Result |
|---|---|---|
| adventure/fancy-web | copied | ✅ |
| atc/fancy-web | copied | ✅ |
| battlestar/fancy-web | copied | ✅ |
| canfield/fancy-web | built by the hall with Vite (port untouched) | ✅ |
| gomoku/fancy-web | built by the hall with Vite (port untouched) | ✅ |
| hangman/fancy-web | copied | ✅ |
| hunt/fancy-web | copied | ✅ |
| pom/fancy-web | copied | ✅ (still "compositing shadows" 3.5 s after load on a cold GPU; not an error) |
| rain/fancy-web | copied | ✅ |
| robots/fancy-web | built by the hall with Vite (port untouched) | ✅ |
| robots/fancy-web-remastered | built by the hall with Vite (port untouched) | ✅ |
| robots/procedural-web | copied | ✅ |
| sail/fancy-web | copied | ✅ |
| snake/fancy-web | copied | ✅ |
| tetris/fancy-web | copied | ✅ (released 2026-09-26, see §10) |
| trek/fancy-web | copied | ✅ |
| trek/procedural-web | copied | ✅ |
| worm/fancy-web | copied | ✅ |
| worms/fancy-web | copied | ✅ |
| wump/fancy-web | copied | ✅ |

The Vite builds import each port's own `vite.config.ts` with Node's type
stripping (no temp file next to the config), use a temp `cacheDir`, and
write only into `arcade-hall/dist/`. `scripts/build.mjs` snapshots every
file of each built port before and after and aborts if anything changed; it
has never tripped.

## 2. Port problems noticed (not fixed — ports are read-only)

| Port | Problem | Why it matters |
|---|---|---|
| `atc/fancy-web` | 🟢 Released; no `package.json`. Until 2026-09-26 its `media/` was empty and its README badge said *in progress* (§10). | AGENTS.md §6.2/§6.6: a build manifest is part of the released baseline. |
| `trek/fancy-web` | 🟢 Released; no `package.json`. Until 2026-09-26 its `media/` was empty and its README badge said *in progress* (§10). | Same. |
| `hangman/fancy-web` | 🟢 Released, but no `tests/`, no `src/`, no `package.json` (a single-file `index.html` plus 89 MB of raster art in `references/`); page title still says *POC*. | Baseline gaps (§6.2, §6.6); 89 MB is the second-heaviest thing the hall ships. |
| `snake/fancy-web`, `worm/fancy-web` | 🟢 Released, but no `tests/`, no `src/`, no `package.json` (single-file `index.html`); page titles say *mockup* / *animation mockup*. | Baseline gaps (§6.2); the page title shows in the browser tab and in the hall's frame title. |
| `adventure/fancy-web` | README says *🟠 In Progress (Implementation Phase)* while `progress.md` says 🟢 Released. The whole `bsdgames/adventure/ports/` folder is **untracked in git**, so a build from a clean clone would not contain it. `assets/` is 145 MB of raster art; a stray `agy resume.txt` and a `poc/` folder sit in the port root and ship at run time. | Status mismatch; deploy from a clean clone would miss a released port; size. |
| `battlestar/fancy-web`, `robots/procedural-web` | Untracked in git as well (uncommitted work in this working tree). | Same clean-clone caveat until committed. |
| `robots/fancy-web`, `gomoku/fancy-web` | `vite.config.ts` uses the default `base: '/'`, so the ports' own `npm run build` output only works at a domain root. | Irrelevant to the hall (it builds with `base: './'`), relevant to a standalone deploy under a sub-path. |
| `robots/fancy-web`, `robots/fancy-web-remastered` | Single JS chunks over 500 kB (Vite warns). | Load time on slow links; not a hall problem. |
| `tetris/fancy-web` | Page title says *POC*. | It shows in the browser tab and in the hall's frame title. |

## 3. Manifest / `progress.md` mismatches

Found by `scripts/build-manifest.mjs` (see `diagnostics` in `data/games.json`).
`progress.md` statuses were **not** edited.

1. **Summary vs tables.** The Summary row says *🟢 Released 10 (`robots`,
   `snake`, `worm`, `gomoku`, `wump`, `atc`, `trek`, `hangman`, `pom`,
   `worms`)*, but the per-category tables mark **8** games 🟢: `canfield`,
   `gomoku`, `hangman`, `pom`, `robots`, `snake`, `worms`, `wump`. The
   Summary includes `worm`, `atc`, `trek` (🟠 in their tables) and omits
   `canfield` (🟢 in its table).
2. **Game 🟠 while a port is 🟢** (allowed by AGENTS.md §6.6 while the
   canonical docs are incomplete, but worth a look): `adventure`, `atc`,
   `battlestar`, `hunt`, `rain`, `sail`, `trek`, `worm`. The hall treats a
   program as *playable* whenever a released port exists.
3. **Port README vs `progress.md`**: `adventure/fancy-web` (README *In
   Progress*) is 🟢 Released in `progress.md`. (`atc/fancy-web` and
   `trek/fancy-web` had the same mismatch until 2026-09-26, §10.)
4. **Reserved row without a folder**: `robots/classic-web` (🔴 Unclaimed) —
   informational; the hall does not show unclaimed reservations.
5. **Released without screenshots**: `atc/fancy-web`, `hangman/fancy-web`,
   `trek/fancy-web` — resolved 2026-09-26 (§10); their READMEs embed the
   new screenshots.
6. **Not planned, but `progress.md` said "Docs done; ready to
   implement"** for the sixteen programs the owner moved to the museum —
   resolved 2026-09-26 (§10).
7. **Captures with no capture routine.** `docs/scripts/capture-screenshots.sh`
   has no routine for the `media/*.txt` of `backgammon`, `battlestar`,
   `boggle`, `cribbage`, `hack`, `hunt`, `mille` and `worm`. `fortune` was in
   the same state, and its three captures turned out to be hand-written, not
   program output (§10). These eight have not been checked; the hall shows
   the first capture of each as a burn-in ghost or an attract screen.

## 4. Canonical-doc inconsistencies the generator had to work around

The generator reads authors and first-release years from each game's
README header first, then `about.md`. Formats vary a lot (bullets, tables,
prose). Differences worth reconciling in the canonical docs (not edited):

- `sail`: README *First released: ~1988*; `about.md` dates the original to
  1980 (Dave Riggle, PDP-11/70). The hall shows 1988 (README wins).
- `trek`: README *First released: 1980 (4BSD)*; `about.md` *Author (C,
  1976)*. Both defensible (written vs shipped); the hall shows 1980.
- `dm`: README *UC Berkeley, 1987*; `about.md` *First shipped: BSD 4.3 Tahoe
  (June 1988)*. The hall shows 1988.
- `wump`: README *First released: 1973 (original BASIC), 1989 (BSD Unix
  port)* — the hall shows 1973, the year of Yob's original.
- No machine-readable author block in the README header of `backgammon`,
  `caesar`, `cribbage`, `hangman`, `mille` (only under *At a Glance*),
  `morse`, `pig`, `tetris`; `canfield` and `monop` have none in `about.md`.
  The generator falls back to prose patterns; a uniform
  `**Original author(s):** … · **First released:** …` header line in every
  game README would make the extraction exact.
- `countmail`, `wargames`, `morse`, `pig`, `number`, `ppt`, `wtf`, `dm`,
  `snake` credit an institution rather than a person; the hall shows the
  institution.

## 5. Triage — decided by the owner (2026-09-26)

The first cut proposed nine programs for a *Terminal Toybox* bundle. The
owner decided instead that sixteen programs will not be ported and belong in
the hall as museum pieces, like `dm`: `arithmetic`, `banner`, `bcd`,
`caesar`, `countmail`, `factor`, `fortune`, `morse`, `number`, `pig`, `ppt`,
`primes`, `quiz`, `random`, `wargames`, `wtf`. The one-line reasons on their
plaques are mine, written from each program's canonical docs, and marked
*(Owner's decision, 2026-09-26.)* in [`port-triage.md`](./port-triage.md) —
edit them there. No proposals remain open. Tally: 17 playable, 9 coming
soon, 17 not planned.

## 6. Deploy notes

- `dist/` is ~450 MB, almost all of it the ports' own raster art
  (`adventure` 154 MB, `hangman` 89 MB, `trek/procedural-web` 39 MB,
  `robots/procedural-web` 31 MB — the last two mostly screenshots in
  `media/`). The hall itself is ~2.7 MB (vendored Three.js is 2.1 MB of it; `marked` 40 KB).
- Everything is relative-path, hash-routed and static: GitHub Pages (from a
  workflow artifact), Netlify, Cloudflare Pages or any static host works,
  under any sub-path. `.nojekyll` is written for Pages.
- Fonts come from Google Fonts; offline, the hall falls back to system
  fonts (marquees are still painted, in fallback faces).

## 7. Other checks (Playwright, 2026-09-25)

- **Quality ladder:** SwiftShader with `?quality=high` stepped itself down
  High (10 fps) → Low (18 fps) → Lite, with the reason shown in Settings. A
  software renderer without an override opens the Directory; no WebGL opens
  the Directory.
- **Reduced motion:** with `prefers-reduced-motion` the camera cuts (no
  flight animation), the lamp panels, dust and attract crossfades stop.
- **Gamepad:** verified with a synthetic pad injected into
  `navigator.getGamepads` (D-pad right ×2 → battlestar, A opens its panel,
  B closes it, RB moves to the next zone). **Not tested with physical
  hardware.**
- **Keyboard / mouse / touch:** arrow keys, Enter, Escape, Q/E, H, M, ?, /,
  cabinet picking and the Directory were exercised with zero page errors.
- **Audio:** toggled on and driven through zone changes without errors;
  nobody has listened to it critically yet (the owner's listening pass is
  still to come, as for the showcase ports).

## 8. Owner review of the first version (2026-09-26)

The first version used *Night Shift* (a machine room turned arcade), a
direction I had chosen without asking. The owner's verdict: *"kacau sekali,
jelek"* — chaotic, ugly — with two concrete defects, both confirmed by
measurement before fixing:

| Defect | Cause | Fix | Guard |
|---|---|---|---|
| Terminals stacked into the mainframes | In every bay with five exhibits the end cabinets stood ~19 cm inside the rack rows (8 cabinets). The layout test compared cabinet *centres* with the bay, not their *bodies* with the racks. | Rows re-packed between obstacles; then the whole room replaced (no racks). | `tests/hall-logic.test.mjs`: exhibit footprints vs every obstacle and every other exhibit (fails on the old layout). |
| → moved the view to the left | "Next" followed catalog order, which runs right-to-left on screen in bays on the left wall. | Exhibits are ordered left to right as seen from the zone's camera stop; the HUD lists them in the same order. | Test: → moves right on screen in every zone (fails on the old order). |

The owner then chose the **tidy classic arcade** from three options and kept
fly-to-each-cabinet navigation. See [art-direction.md](./art-direction.md) and
ADR-007's revision note.

## 9. Things tried and dropped

- **4× MSAA on the composer target.** A multisampled half-float target
  rendered a black frame on ANGLE/D3D11 (RTX 4060, Chromium). High uses
  FXAA after tone mapping instead.
- **The whole *Night Shift* room** (racks, cable trays, fluorescent troffers,
  a mirror floor, haze cones, dust, pendant lamps in eleven colours, wall
  stencils) — rejected by the owner, see §8.
- **Fully saturated coloured lights** (Night Shift): lit every bay in one flat
  colour. The arcade uses warm white light only; colour is on the cabinets.
- **Rows 3.5 m apart** (first arcade cut): the camera in front of a half-row
  sat against the backs of the row before it and cut off the marquees. Rows are
  now 5 m apart.
- **A glass top on the cocktail tables**: it reflected the room and turned
  the tables into grey slabs; the screen now shows through directly.
- **A back button in the top-left corner while playing.** It covered port
  titles and menus (robots/procedural-web). It is now a slim tab on the left
  edge at mid-height, which widens on hover or focus.
- **White as a zone colour** (Card Games, `#f4e7cf`): with the same trim
  glow as every other zone it glared, and the focus highlight added more on
  top (§10).

## 10. Owner review of the classic arcade (2026-09-26)

| Owner's question | Cause | What changed |
|---|---|---|
| Why is canfield so bright? | Card Games was paper white, the one near-white zone colour; every trim glowed at the same fixed strength and focus added a fixed boost on top, so the white trim was several times brighter than a red or blue one. | Card Games is blue `#6f86ff`. Trim glow and the focus boost are now scaled by the colour's luminance (`glowFor` in `src/hall/cabinets.js`), so every zone reads at about the same brightness. |
| Tetris has a port — why *coming soon*? | `progress.md` had the port 🟠 In Progress; the hall shows a program as playable only when a port is 🟢. | On the owner's instruction, `progress.md` marks `tetris` and `tetris/fancy-web` 🟢 Released (2026-09-26). Tetris is now a lit cabinet; the launch check covers it (§1). |
| Why do atc and hangman show the original screen? | Their ports had no screenshots in `media/`, so the hall fell back to the original binary's capture. | On the owner's instruction, screenshots of the ports were added to `media/` of `atc/fancy-web` (3), `hangman/fancy-web` (4), `trek/fancy-web` (3) and `tetris/fancy-web` (3), taken with Playwright. Only new PNG files — no port file was changed. |
| Sixteen programs will not be ported. | — | They are glass museum cases in their own zone's rows (§5); their own output from `media/*.txt` is printed on green-bar paper inside, the reason is on a brass plaque. |

**Follow-up, the same day, on the owner's go-ahead** (*"ya, rapikan"*):

- **Game-level ADRs.** Each of the sixteen has
  `bsdgames/<game>/docs/decisions/<game>-001-skip-port.md` (Accepted,
  2026-09-26), modelled on `dm-001`, with the options that were weighed
  — a faithful port, the best idea from its `port-ideas.md`, the first
  triage's proposal, the museum piece — and its `decisions/README.md`
  lists it. The hall's plaques link these ADRs instead of the triage doc.
- **`progress.md`.** The sixteen rows read "Docs-only; port skipped by ADR
  `<game>-001`", as `dm`'s row does, still under 🟠 (the legend has no
  separate docs-only status); the Summary says so. The tetris port row no
  longer mentions a stale README.
- **Game READMEs.** The sixteen say *📖 Docs only — port skipped by ADR*,
  "This folder documents…" instead of "…is the modernised port of…", and
  *Running the Original* instead of *Running the Port*.
- **Port READMEs.** `atc/fancy-web` and `trek/fancy-web`: status badge
  *released*, screenshots embedded. `tetris/fancy-web`: status *Released
  (2026-09-26)*, screenshots embedded. `hangman/fancy-web`: screenshots
  embedded. Nothing else in these ports was touched.

**Canonical-doc corrections, the same day, on the owner's go-ahead**
(*"ya, perbaiki"*). While writing the sixteen skip ADRs, the agents found
places where a museum program's docs disagreed with the program. Each was
settled against the upstream source in `BSDGames-master/` and, where
behaviour mattered, the original built from it (or Debian's `/usr/games`
binary) in WSL, then corrected in place; each ADR's *Negative / Risks* notes
what was corrected. Among them: `caesar` (`Khoor Zruog` decodes to
`Ebiil Tloia`, not `Hello World`), `morse` (`-s` was described backwards
in five docs), `number` (default output is one line per 10³ group), `ppt`
(feed-hole position, 11-character rows), `primes` (range rule, stdin limit,
a SIGFPE on 64-bit builds above 65537² − 1), `banner` (undefined characters
are refused, not blanked), `wargames`, `pig`, `wtf`, `bcd`, `factor`,
`arithmetic`, `countmail` (also its `catalog.md` line) and `fortune`
(offsets are 64-bit big-endian; code shown as "upstream" was not). **The
three `fortune` captures were hand-written** — invented quotes in an invented
format; they were re-made from `fortune` built from source, and
`capture-screenshots.sh` gained a `capture_fortune` routine so they can be
reproduced. Every `port-ideas.md` and `diff-log.md` of the sixteen now opens
with a one-line note that no port is planned.

