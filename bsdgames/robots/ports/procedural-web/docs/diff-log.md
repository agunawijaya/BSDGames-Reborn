# `robots` `procedural-web` — Diff Log

Feature-by-feature record of what this port kept from the original
BSDGames `robots`, what it changed, added or removed, and why. The
canonical [`spec.md`](../../../docs/spec.md) is the contract; where it
and the C disagree the port follows the C
([ADR 007](./decisions/007-source-over-spec.md)).

**Legend:** 🟩 Kept · 🟨 Changed · 🟦 Added · 🟥 Removed · 🟪 Reinterpreted

---

## 1. Rules and engine

| # | Feature | Status | Notes |
|--:|---|:---:|---|
| 1 | Field | 🟩 | `Field[23][60]` as an occupancy count; playable squares rows 1–22 × columns 1–59, border at row 0 / column 0 inside the array and at row 23 / column 60 outside it (`robots.h:53-54`, `move.c:250`). Canonical spec says 0–59 × 0–22 — wrong, see ADR 007. |
| 2 | Robot AI | 🟩 | `sign(dy), sign(dx)` per robot in slot order (`move_robs.c:66-67`); clamping kept even though greedy steps never need it. |
| 3 | Collisions | 🟩 | Resolved after every robot has moved: a robot on your square kills you; `Field > 1` turns every robot there into scrap (`move_robs.c:83-107`). Crossing robots do not collide. |
| 4 | Scrap | 🟩 | `Scrap[]` gets one entry per dead robot; a heap counts ≥ 2 in `Field`, so `eaten()`'s `== 1` means a live robot. |
| 5 | Safety net | 🟩 | Every move except `w` — steps, `.`, runs, `>`, counts — is refused (beep) if the target is out of bounds, occupied, or reachable by a robot (`do_move`, `eaten`). Only waiting and teleporting can kill you. |
| 6 | Robot count | 🟩 | min(10 × level, 40) (`make_level.c:74-76`); placement order `Robots[n-1]` first, then you, by rejection sampling (`rnd_pos.c:49-62`). |
| 7 | RNG | 🟩 | glibc `rand()` TYPE_3 reimplemented bit for bit (`src/engine/rng.js`): seed N = `srand(N)`, so a seed deals exactly the original's layout. The original seeds from `getpid()`; the port offers a random seed or a chosen one. |
| 8 | `get_move` | 🟩 | A resumable state machine with the C's loop order: auto-teleport check, running, count, then a key; digits accumulate straight into `Count`; ESC in a count jumps back to `over:` keeping the count and the *previous* `Cnt_move` (a quirk, kept and tested). |
| 9 | Runs, `>`, counts | 🟩 | As the C: a blocked run stops silently; a refused step in a count beeps and resets the count. |
| 10 | Count + run hang | 🟨 | `99L` loops forever in the original once the run is blocked (the oracle times out: scenario `count-run-hang`). The port drops the count *only there* and returns the turn (a toast says so). The one behaviour change in the engine. ADR 007. |
| 11 | `t` teleport | 🟩 | `rnd_pos()`, then the robots move; may land within reach of a robot. Typeahead is flushed afterwards, as `flush_in()` does (`move.c:185`). |
| 12 | `w` wait | 🟨 | **Safe by default** (owner decision 2026-09-25): `w` stops before a robot can reach you and is refused if one is already next to you. The original risky wait — no safety, robots move until the level ends or you die — is "Original w" in Setup (`&w=risky`) and is what the engine and the golden tests use by default ([ADR 005](./decisions/005-wait-semantics.md)). |
| 13 | Wait bonus | 🟩 | +1 per robot that dies while you wait, paid when you clear the level (`move_robs.c:93-94`, `play_level.c:106-111`). The man page's "10% for each robot" is 10 % of the robot's 10 points — the two agree; the help says so. |
| 14 | `-a` advance | 🟩 | Start on level 4; +600 is paid when you **clear** the start level, not at the start (`play_level.c:99-105`). Canonical T-12 says otherwise — ADR 007. |
| 15 | `-t` auto-teleport | 🟩 | `must_telep()` checked at the top of every `get_move` loop. |
| 16 | `-r` real time | 🟦 | Reimplemented (spec lists it as out of scope): robots step after 3 s with no key, only while the game is waiting for a key — `play_level` cancels the alarm as soon as `get_move` returns, so it never fires during a wait or a run. Logged as byte 1 in replays. |
| 17 | `-A` auto-bot | 🟩 | `auto.c` ported with its quirks: it reads the *screen*, so the four `+` border corners look like robots; dead robot slots (y = −1, x kept) still count as "closest robot"; `move_between` uses integer division. Whole auto-bot games match the C. |
| 18 | `-j` jump | 🟨 | Presentation only in the original (no refresh during runs); here it skips the animation of runs, counts and waits. |
| 19 | `-n`, `-s`, score file argument | 🟥 | Multiple games per run, "show scores and exit", alternate score files: replaced by the web page's own flow (another game, the table in Setup). |
| 20 | `q` | 🟩 | "Really quit?"; anything but `y` continues; `y` ends the game with no epitaph and **no score**, as `quit(0)` does. Canonical spec says it goes to the score summary — ADR 007. |
| 21 | `^L` | 🟩 | Accepted, does nothing (the screen never needs redrawing). |
| 22 | Unknown keys | 🟨 | Beep + count reset as the original — except the port's own shortcuts (`v p m s ? \` `` ` ``), which the original would have beeped at. |
| 23 | Level after death | 🟨 | The C's `for` loop runs `Level++` before noticing the death, so its score file records one level too many. The engine keeps the C's value (golden traces match); the high-score table stores the level you died on and says so. |
| 24 | Epitaph | 🟩 | `AARRrrgghhhh....` printed at your square, running right over the field and past the border (`main.c:177-178`). On the classic screen and on the Death Proof. |
| 25 | Screen | 🟩 | The engine paints a 24 × 80 buffer at the same points as the curses calls — border, legend, score at (21, 69), "Teleport!", "Advance bonus", "Wait bonus", "Really quit?" at (22, 62) — so the classic view *is* the original screen (golden-tested). |

## 2. Added (all opt-in or presentation)

| # | Feature | Status | Notes |
|--:|---|:---:|---|
| 26 | AI variants | 🟦 | Coordinated (sidesteps scrap when a strictly-closer detour exists) and Hunter-killer (the farthest robot, brass-bound, two greedy steps that stop on scrap or you; `eaten()` knows its reach). Classic is the default. [ADR 004](./decisions/004-ai-variants.md). |
| 27 | Safe wait | 🟦 | The page's default since 2026-09-25: `w` stops before a robot reaches you (or refuses to start next to one) and keeps the bonus earned so far. ADR 005. |
| 28 | Next-turn preview | 🟦 | Pencil ghosts (dashed footprint + `+`) where each robot steps; red-pencil rings on the crashes that step causes; hover a square next to you to preview that move instead. From the engine's own `moveRobots()`, so exact in every AI mode. |
| 29 | Danger cue | 🟦 | Graphite cross-hatching on the squares a robot reaches next turn (`eaten()`), faded with distance from you so 40 robots do not paper the sheet. |
| 30 | Hint panel | 🟦 | Depth 3–4 search: best key and why, bait square and path (non-photo blue), exact forecasts for `w`, `>` and teleport risk. ADR 006. |
| 31 | Override | 🟦 | Invulnerable, safe teleports, freeze, reveal N turns, skip level, set level; badge, CHEATED stamp, excluded from scores and replays. All-off = baseline (tested on every golden trace). ADR 006. |
| 32 | High scores | 🟨 | Top 10 in `localStorage` (the original: 22 entries, 5 per uid, binary file). The classic view still prints the table in the original's format at row 1, column 15 when you make it. |
| 33 | Replays | 🟦 | Seed + consumed bytes; the viewer rebuilds every turn (play, pause, step, scrub). |
| 34 | Input | 🟦 | Arrows, numpad (by physical code, so numpad digits move and the top row counts), Home/End/PgUp/PgDn, Shift = run, click/tap a square next to you, touch buttons for `t w > .`. |
| 35 | Accessibility | 🟦 | Okabe–Ito inks, high contrast, reduced motion, `s` status line, ARIA live turn summaries. |
| 36 | Sound | 🟦 | Web Audio synthesis, muted by default (see §4). |

## 3. Presentation — "Pied Type"

| # | Feature | Status | Notes |
|--:|---|:---:|---|
| 37 | The field | 🟪 | A forme on the imposing stone: a ruled make-up sheet (non-photo-blue grid) inside wooden furniture and an iron chase with brass quoins. |
| 38 | Robots `+` | 🟪 | Cast type-metal sorts with an extruded, red-inked `+`, ink haze round it and crept over the edges. They rock-walk: tip onto the leading edge and hop. |
| 39 | You `@` | 🟪 | A maple wood-type sort, a little taller, black `@`; a lamp pool follows you. |
| 40 | Heaps `*` | 🟪 | Pied type: fallen sorts in a jumble over a radial ink splat that reads as `*` from above. |
| 41 | Crashes | 🟦 | Robot + robot: slam, topple, metal flecks, ink droplets that spot the paper, a star splat, a deleatur stroke. Robot + scrap: topple onto the pie, dust, a smaller splat. Big turns (≥ 3 kills, or a long chain in a wait) slow down with a push-in and depth of field; a red-pencil combo count (`×7`, `stet!` at 6+). |
| 42 | Teleport | 🟦 | A proofreader's move mark: circle, curve, arrow, landing ring; the sort lifts and glides; a faint ghost `@` stays where you left for a few turns. |
| 43 | Death | 🟦 | Your sort is knocked over; a proof-press cylinder rolls across; the sheet's back shows the type's bite; the proof is pulled and turns to face you with the epitaph at your square. Any key skips. |
| 44 | Level change | 🟦 | The pie flies back up into the dark; the new lead drops in over a fixed spread (denser clatter as the count rises); the room dims a step per level to 40; a slug card "Level 3 · 30 robots", `FULL FORME` at 40. |
| 45 | Classic / split | 🟦 | The original screen in phosphor; split stacks the forme over it in lock-step. |

## 4. Sound

Room tone and a wall clock; a pressure drone that rises with the level and
swells when a robot is within two squares; a maple *tock* for you; a shower
of lead ticks for the robots, brighter as they close in; crash clacks with
a metal ring pitched up a pentatonic step per crash in a chain; thunks for
robots into scrap; pencil scratch and drop for teleport; a counter bell on
level clear; the press (sub thump, cylinder rumble, paper) on death; a soft
knock (or a BEL in classic view) for refused moves. Not yet reviewed by
ear by the owner.

## 5. Owner review — 2026-09-25

- **Bug: the Death Proof could not be dismissed.** Starting a new game
  (`y`, or New → Start) ran the level drop-in, which never took the proof
  sheet away, so it stayed over the new game; the game-over strip's ×
  closed the strip but not the sheet. Fixed (`Stage.clearDeath()` on every
  new game, on every level transition, and when the strip closes; opening
  Setup closes the strip). Three browser checks now cover it.
- **`w` felt like a suicide button.** It is the original's rule (verified
  on the Debian binary and in the source), but the owner chose the safe
  wait as the default; the original stays one option away. ADR 005.

## 6. Narrative

**Verification first.** Before any visual work the port built an oracle:
the unmodified upstream C compiled against a fake curses with scripted
stdin and `getpid()` returning a seed. Writing the engine in the C's
order made the golden tests pass on the first run — including whole
auto-bot games, which depend on details no doc mentions (the auto-bot
reads the screen, sees the border corners as robots and counts dead robot
slots). The oracle also found an infinite loop in the original and
confirmed that the canonical docs are wrong in a dozen places (ADR 007,
[`notes.md`](./notes.md)).

**Art direction, and the correction that made it.** Three directions were
written up ([`art-direction.md`](../art-direction.md)); "Pied Type" won
because the modern view and the classic view become the same glyphs. The
first build had maple robots with red crosses on a floor of lead quads.
Two things failed the art-director pass: a clean red `+` on a pale block
reads as a first-aid kit, and the quad grid read as bathroom tile, on
which graphite could not be seen. The fix sharpened the concept: **the
robots became type metal — machines, literally — and you stayed wood**,
and the floor became the compositor's ruled make-up sheet, where ink,
graphite, red pencil and non-photo blue all belong. Readability jumped.

**Pressure without noise.** At 40 robots the preview and hatching covered
the whole sheet; fading them with distance from you kept the information
where decisions are made. Later passes made the Hunter-killer's brass band
a ferrule round the top (it vanished at play scale as a side band), moved
falling sorts lower (raking light turned height into stray shadows), and
stacked the split view vertically (the 59 × 22 forme is width-limited
anyway).

**Performance.** 58 fps with 40 robots under chain load on a GPU; shaders
used first mid-game (particles, the press) are precompiled at load; a
CPU-only Lite profile (Lambert, no reflections) reaches ~28 fps.

## Cross-references

- [`../../../docs/spec.md`](../../../docs/spec.md) — the canonical contract.
- [`./decisions/`](./decisions/) — ADRs 001–007.
- [`./notes.md`](./notes.md) — canonical-doc discrepancies, fancy-web notes, open items.
- [`./comparison.md`](./comparison.md) — this port vs fancy-web.
