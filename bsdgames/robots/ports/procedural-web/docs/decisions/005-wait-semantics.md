# ADR 005 — `w`: Safe Wait by Default, the Original Risky Wait in Setup

- **Status:** Accepted, amended 2026-09-25 (owner decision — see the end)
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner, via the port brief), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

`w` in the original sets `Waiting` and lets the robots move every turn
until they are all dead or you are (`move.c:167-171`, `move.c:57-58`,
`play_level.c:72-90`). No safety check applies: it is the one command
the program does not "save you from" (`robots.6`: "with `w` you take the
risk of dying by miscalculation"). The sibling `fancy-web` port rebound
`w` to a safe wait (its ADR 002). This port's brief asks for the original
as the default and an optional, clearly labelled safe variant, off by
default.

Two related questions:

1. **The wait bonus.** The man page says "a bonus of 10% for each robot
   which died after you decided to wait"; the code adds 1 per such robot
   (`move_robs.c:93-94`, `play_level.c:113-118`). Canonical `spec.md`
   calls this an ambiguity.
2. **What a safe wait should do** when it stops.

## Options Considered

### Option A — `w` safe by default (as fancy-web)

**Rejected:** removes the game's only real gamble and contradicts the
brief and the man page.

### Option B — Original `w` only

**Pros:** exact. **Cons:** the brief asks for the variant as an option.

### Option C — Original `w` by default; "Safe wait" extension, off by default (chosen)

With the extension on, before each waiting turn the engine checks
`eaten()` on your square; if a robot would reach you, the wait stops, you
get the turn back (a soft knock, "wait stopped"), and the bonus earned so
far is kept — it is still paid only if you clear the level, exactly like
the original bonus. The option is labelled "Safe wait (not in the
original)" in the setup panel and games played with it carry a `safe-w`
tag in the high-score table.

## Decision on the bonus

The two texts agree once read together: a robot is worth 10 points
(`ROB_SCORE`), and 10 % of 10 is 1. The port pays **+1 per robot that dies
while you wait, added when you survive to the next level**, which is what
the code does and is golden-tested (`smart-*` traces show `Wait bonus: N`
on the original screen). The in-game help states it as "+1 per robot (10 %
of its 10 points)".

## Amendment 2026-09-25 — owner decision: safe wait is the default

In play the owner pressed `w` early in a level and died at once, and
called it a suicide button. Checked against the original: the Debian
binary `/usr/games/robots` does exactly the same (three runs, `w` at the
start of level 1, `AARRrrgghhhh....` each time), and the source has no
safety for `w` by design (`move.c:57-58, 167-171`; the man page: "with w
you take the risk of dying by miscalculation"). Options offered: keep the
original with a confirm-on-fatal warning, make the safe wait the default,
or leave it. **The owner chose the safe wait as the default** (Option A
above, which this ADR first rejected).

What changes:

- The page starts every game with `safeWait: true`. Setup has
  **"Original w"** (never stops — the 1984 rule); the URL takes
  `&w=risky`. Scores of original-`w` games carry an `original w` tag.
- Safe wait also refuses to *start* when a robot is already next to you
  (that robot would land on you in the first waiting turn) — a gap found
  while making it the default; now a test.
- The engine's own default stays the original, so the golden tests
  against the C are unchanged; only the page's default moved.
- The hint panel forecasts whichever `w` is in force (safe wait: "robots
  advance N turns, then it stops").

## Consequences

- The hint panel forecasts the risky wait exactly ("w now: all 6 crash in
  4 turns, +6 bonus" or "w now: you die in 3 turns").
- With every extension off the engine is byte-identical to the C.
