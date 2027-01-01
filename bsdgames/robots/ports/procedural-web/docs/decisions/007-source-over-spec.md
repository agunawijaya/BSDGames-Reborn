# ADR 007 — Where `spec.md` and the C Disagree, This Port Follows the C

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner — "original C source is ground truth"
  in the brief), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

The Universal Port Contract says a port implements canonical `spec.md`
and fixes the canonical docs by PR when reality contradicts them. The
brief for this port says the C source is ground truth and forbids edits
outside `bsdgames/robots/` except two index files. So a rule is needed
for disagreements.

This port built an **oracle**: the unmodified upstream C compiled against
a fake curses with scripted input and `srand(SEED)`
(`scripts/oracle/`), and 46 golden traces that the engine matches event
by event and screen by screen (`tests/golden.test.js`). Reading the source
against the docs turned up the discrepancies below.

## Options Considered

### Option A — Follow `spec.md` where they differ

**Rejected:** would knowingly ship behaviour the original never had.

### Option B — Follow the C; record every discrepancy with `file:line` and a proposed canonical fix (chosen)

### Option C — Follow the C and edit canonical docs directly

**Rejected for this change set:** outside the brief's allowed edits.
Proposed fixes are listed in [`../notes.md`](../notes.md) for the owner.

## Decision

**Option B.** Discrepancies found (all verified by the oracle):

| # | Canonical doc says | The C does | Where |
|---|---|---|---|
| 1 | Field bounds `0..59 × 0..22` | Playable squares are rows 1–22, columns 1–59; row 0 / column 0 are the border inside `Field[][]` | `move.c:250-251`, `rnd_pos.c:56-57`, `init_field.c:86-107` |
| 2 | Moving outside is the only refused move; "run commands stop short" | Every move except `w` — single steps, `.`, counts, runs, `>` — is refused if the target is next to a robot (`eaten()`), with a beep; only `w` and teleport landings can kill | `move.c:250-263`, `279-296` |
| 3 | A heap has `Field == 1`, so a robot entering makes 2 | A heap always counts ≥ 2 (every robot that died there); `eaten()` relies on `== 1` meaning a live robot | `move_robs.c:88-96`, `move.c:291` |
| 4 | `-a` bonus shown at the start ("score shows +600") | Paid when you **clear** the start level; nothing if you die on it | `play_level.c:99-105` |
| 5 | `q`: "print no epitaph; skip to score summary" | `quit(0)`: ends the program, no score recorded | `move.c:161-166`, `main.c:198-205` |
| 6 | Wait bonus "ambiguity" | +1 per robot = 10 % of `ROB_SCORE` (see ADR 005) | `move_robs.c:93-94`, `play_level.c:106-111` |
| 7 | (not mentioned) After a death `Level` is one higher than the level you died on (the `for` loop's `Level++` runs first), so the score file records it | `main.c:171-178` |
| 8 | (not mentioned) A count in front of a run (`99L`) hangs once the run is blocked | `move.c:72-75`, `253-258` |
| 9 | (not mentioned) The auto-bot reads the screen: border corners `+` look like robots; dead robot slots still count as "closest robot" | `auto.c:153-159`, `178-196` |
| 10 | (not mentioned) ESC inside a count keeps the count and repeats the *previous* count command | `move.c:101-110` |
| 11 | (not mentioned) Teleport and run+count interplay with `-t`: the auto-teleport check runs at the top of every `get_move` loop | `move.c:70-71` |
| 12 | Real-time `-r` "out of scope" | Reimplemented: robots step after 3 s without input, only while the game waits for a key (`alarm(0)` right after `get_move`) | `play_level.c:75-78`, `move_robs.c:53-54, 109-124` |

What the port does about each:

- 1–6, 9–12: behaves exactly as the C (golden-tested).
- 7: the engine keeps the C's `Level` (the classic screen and golden traces
  match); the high-score table records **the level you died on** and says
  so in its header note — a presentation fix, not a rule change.
- 8: the one deliberate fix. Where the C would loop forever, the engine
  drops the count and returns the turn to you (`countDropped` event); the
  oracle scenario `count-run-hang` pins that the C hangs and the port does
  not. Nowhere else does behaviour change.

## Consequences

- Canonical docs remain as they are in this change set; `notes.md` lists
  the proposed canonical edits line by line.
- Canonical test scenario T-12 ("score shows +600" at start) is checked
  against the C's behaviour (+600 on clearing level 4).
