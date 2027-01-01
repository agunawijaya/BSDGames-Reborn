# ADR 006 — Two Cheat Layers: Hint Panel and Override

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner, via the port brief — "consistent with
  the other showcase ports"), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

The showcase ports (`trek/procedural-web`, `hunt/fancy-web`,
`battlestar/fancy-web`) share a pattern: a read-only coach panel and an
Override panel that bends rules behind engine flags, with an OVERRIDE
ACTIVE badge, cheated runs kept out of the high scores, and a proof that
with every flag off the engine is the baseline. The brief asks for the
same here: a hint panel on backtick (safest move or best bait position)
and an Override panel with invulnerability, unlimited safe teleports,
freeze robots, reveal next N turns, skip level and set level.

## Options Considered

### Option A — Hints count as cheating too

**Pros:** purist leaderboard.
**Cons:** the hints only *read* the deterministic future the player could
compute by hand (the whole skill of `robots`); treating them like god
mode would discourage learning.

### Option B — Hints allowed, tagged; Override excluded (chosen)

Hints never change state; a score reached after opening the hint panel is
kept with a small pencil tag ("hinted"). Any Override flag or action marks
the game cheated for good — it never enters the high-score table and is
not saved as a replay.

### Option C — No persistence distinction

**Rejected:** makes the table meaningless.

## Decision

**Option B.**

- **Hint panel (`` ` ``)** — `src/engine/hints.js`: a depth-3/4 search over
  your moves using the engine's own `moveRobots()` (exact in every AI
  mode), exact forecasts for `w` and `>`, the teleport risk (share of empty
  squares a robot reaches next turn), and the best bait square drawn on
  the forme as a pencil circle and path.
- **Override (`\`)** — engine flags in `DEFAULT_CHEATS` (`src/engine/game.js`),
  each behind one guard:
  - *Invulnerable*: a robot that would land on you stays where it was; you
    may step next to robots; a wait that can no longer change anything
    stops.
  - *Safe teleports*: `rnd_pos()` also rejects squares a robot reaches.
  - *Freeze robots*: robots hold still; nothing is dangerous; waits and
    `>` stop instead of looping forever.
  - *Reveal next N turns* (view only): the preview draws N turns of robot
    paths, assuming you stand still.
  - *Skip level*, *Set level N*: actions, not flags.
- The HUD wears an **OVERRIDE ACTIVE** badge while any flag is on and a
  `CHEATED` stamp on the game-over proof once anything was used.

## Consequences

- `tests/override.test.js` replays every golden trace with all flags
  switched on and off before the first turn and proves the state hash of
  every turn is unchanged, and checks each flag and the high-score
  exclusion.
