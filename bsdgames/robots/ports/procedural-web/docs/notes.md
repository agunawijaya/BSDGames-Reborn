# Notes — `robots / procedural-web`

Working notes. Decisions live in [`decisions/`](./decisions/); the story
in [`diff-log.md`](./diff-log.md).

## 2026-09-24 / 25 — build log

- Read the upstream C in full before designing; built the oracle
  (`scripts/oracle/`) first. glibc `rand()` in JS matched `srand`/`rand`
  for seeds 0, 1, 42, 31337, 2³¹−1 on the first try; the engine matched
  all 40 initial traces on the first run, then 6 "smart" traces.
- Art-direction pass 1 (maple robots on lead quads) failed review — first
  aid kits and bathroom tile; pass 2 (type-metal robots, maple you, ruled
  make-up sheet) adopted. See the diff-log narrative.
- Performance: shaders first used mid-game were compiling on first use
  (a 400 ms stall at the first crash); now precompiled. Lite profile from
  3.4 to ~28 fps on SwiftShader by dropping reflections and PBR.

## 2026-09-25 — owner review

- Death Proof stuck over a new game (and × not removing it): fixed,
  covered by three browser checks. Cause: the new-game drop-in never hid
  the press sheet.
- `w` "is a suicide button": verified that the Debian binary dies the same
  way (tmux, three runs); owner chose safe wait as the page default
  (ADR 005 amendment). Safe wait now also refuses to start next to a
  robot — before, the first waiting turn could still kill.

## Canonical docs vs the C

Found while porting; all verified against the oracle. Proposed canonical
fixes — **not applied** (outside this change set's allowed edits). ADR 007
records how the port behaves.

| # | Where | Says | Should say (source) |
|---|---|---|---|
| 1 | `spec.md` §Movement preconditions | inside `(0..X_FIELDSIZE-1) × (0..Y_FIELDSIZE-1)` | playable squares are `1..59 × 1..22`; row 0 / column 0 are the border inside `Field` (`move.c:250-251`, `rnd_pos.c:56-57`) |
| 2 | `spec.md` §Movement | only out-of-bounds moves are refused; runs "stop short" | every command except `w` refuses a square that is occupied or next to a robot (`move.c:250-263`, `eaten` `move.c:279-296`); only `w` and teleports can kill |
| 3 | `spec.md` Rule 4 | a heap has `Field == 1` | a heap counts every robot that died there (≥ 2); `eaten()` relies on `== 1` meaning a live robot |
| 4 | `spec.md` §Termination 2 | `q`: "skip to score summary" | `quit(0)` exits; no epitaph, no score (`move.c:161-166`, `main.c:198-205`) |
| 5 | `spec.md` §Scoring, `test-scenarios.md` T-12 | +600 on advancing / "score shows +600" at the start | +600 when the start level is **cleared**; nothing if you die on it (`play_level.c:99-105`) |
| 6 | `spec.md` §Ambiguities, `how-to-play.md` §Scoring | wait bonus is ambiguous; how-to-play's formula is muddled | +1 per robot that dies while waiting = 10 % of `ROB_SCORE`; paid on clearing the level (`move_robs.c:93-94`, `play_level.c:106-111`) |
| 7 | `spec.md` §State | (missing) | after a death `Level` is one higher than the level died on; the score file records that (`main.c:171`) |
| 8 | `spec.md` §Numeric prefixes | "any command can be preceded by a count" | a count before a run command hangs once the run is blocked (`move.c:72-75, 253-258`) — oracle scenario `count-run-hang`; ESC inside a count keeps the count and reuses the previous count command (`move.c:101-110`) |
| 9 | `architecture.md`, `spec.md` | the auto-bot "plays itself" | it reads the screen with `winch`, so border corners `+` count as robots; `closest_robot` scans dead slots (y = −1) too (`auto.c:153-159, 178-196`) |
| 10 | `spec.md` §Turn Order 3 | "If `Field[My_pos]` != 0 after player move → Dead" | true, but unreachable: `do_move` and `rnd_pos` never put you on an occupied square |
| 11 | `spec.md` §Not in scope | real time `-r` is out of scope | it is small and portable: robots move when `SIGALRM` fires while `get_move` is blocked; the alarm is cancelled after every `get_move` (`play_level.c:75-78`, `move_robs.c:53-54, 109-124`) |
| 12 | `robots/AGENTS.md` §5 | "Field size is fixed at 60×23" | 60 × 23 array, 59 × 22 playable |
| 13 | `robots/README.md` note | `diff-log.md` moved to port level | `bsdgames/robots/docs/diff-log.md` still exists at game level (empty template) |

## Bugs noticed in fancy-web

Logged only — `../fancy-web/` is read-only for this port.

1. **Field bounds** include the border row and column (`GRID_WIDTH` 60,
   `GRID_HEIGHT` 23, `inBounds` from 0): 60 × 23 playable squares instead
   of 59 × 22 (`src/game/engine.ts`).
2. **No safety net.** `movePlayer` lets you step onto a robot or a pile
   and die; the original refuses any move onto an occupied square or next
   to a robot. (Seen in the comparison run: random steps died at once.)
3. **Deaths abort the turn.** `advanceRobots` returns as soon as any robot
   lands on you, without resolving (or scoring) the other crashes of that
   turn; the original resolves them all.
4. **`w` is a safe wait** (its ADR 002) and `>` is the same command; the
   original risky `w` is unreachable in its UI.
5. **Missing commands/options:** runs `HJKLYUBN`, numeric counts, `-a`
   (the +600 advance bonus — its diff-log calls `-a` "autobot mode"; `-A`
   is the auto-bot), `-t`, `-r`, `-A`.
6. **RNG:** Mulberry32 over the whole 60 × 23 grid — not seed-compatible
   with the original (not a bug per se; worth noting for replays).

## Open items

- **Listening pass** on the synthesised sound by the owner (not reviewed
  by ear yet; everything is muted by default).
- Live URL.
- A diegetic galley under the chase with the original's legend and the
  score set in lead type (the empty space below the forme invites it).
- The auto-bot plays Classic only; in Coordinated / Hunter-killer it
  still runs the original logic (documented in ADR 004).
- One ~180 ms frame at the moment a level with 40 robots is cleared
  (particles, stains and the new level at once) on the GPU profile.
