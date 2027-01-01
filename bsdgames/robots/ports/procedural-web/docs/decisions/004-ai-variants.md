# ADR 004 — AI Variants: Classic (default), Coordinated, Hunter-killer

- **Status:** Accepted
- **Date:** 2026-09-24
- **Deciders:** Agun Wijaya (owner, via the port brief), Claude Opus
- **Scope:** `bsdgames/robots/ports/procedural-web/` only

## Context

Canonical [`port-ideas.md`](../../../../docs/port-ideas.md) §1 lists AI
variants as difficulty options that must never replace the original:

> *Classic* — the 2-line `sign()` AI. *Coordinated* — robots stagger their
> moves so they can't all be baited into one heap. *Hunter-killer* — one
> "elite" robot moves 2 squares per turn, marked distinctly.

and §7 asks whether variants are a runtime setting or separate modes. The
brief asks for Coordinated and Hunter-killer as selectable modes with
Classic as the default, recorded here.

The original AI is two lines (`move_robs.c:66-67`); its stupidity is the
game. Any variant must stay deterministic, fair (beatable, telegraphed by
the preview and the danger cue) and terminating (a `w` must always end).

## Options Considered

### Coordinated

#### Option C1 — Full reservation table

Robots resolve moves in order and never step onto a square another robot
has claimed this turn, nor onto scrap.
**Rejected:** robots can then never collide, so the first heap can never
form and no level can be cleared — the mode is unwinnable, not harder.

#### Option C2 — Staggered timing (half the robots move each turn)

**Rejected:** makes robots half as fast, which is *easier*, and a moving
robot landing on a resting one still crashes — more collisions, not
fewer.

#### Option C3 — Wreck-aware: sidestep scrap when a detour costs nothing (chosen)

Each robot takes its classic greedy step. If that square holds scrap, it
sidesteps to the non-scrap neighbour that is **strictly** closer to you
(Chebyshev, then Euclidean distance, ties in a fixed order), and only if
none exists does it charge into the heap. Robots still ignore each other.

This is exactly "can't all be baited into one heap": the scrap corridor
trick stops working, you must crash robots into *each other*, and heaps
become walls that funnel robots — and funnelled robots sidestepping round
the same heap into the same square is a new way to make them crash.
Because every step is strictly closer, a robot reaches you or dies within
59 turns: waits always end. With no heaps in the way it *is* Classic.

### Hunter-killer

#### Option H1 — Elite = a random robot, 2 steps, pass-through

**Rejected:** a random elite can spawn two squares from you on turn one
(unfair), and passing through scrap on its first step would be invisible
magic.

#### Option H2 — Elite = the robot farthest from you at level start; 2 greedy steps that stop on scrap or on you (chosen)

The farthest robot is chosen (ties: lowest slot), so the hunter comes
from across the field — dramatic and fair. Each turn it takes one greedy
step, and if it has not reached you or a heap, a second from its new
square. It dies on scrap like anyone else and scores 10. The
original's safety net ("the program will save you from typos",
`robots.6`) is kept honest: `eaten()` also covers the squares the elite
can reach in two steps, so normal moves still never walk you into it, and
the danger hatching shows its larger reach. The elite wears a brass band
(shape, not only colour).

### Mode or setting?

Chosen: a **mode picked when starting a game**, recorded with the score
(the high-score table shows the mode tag), not a mid-game toggle — a
mid-game change would make scores incomparable and replays ambiguous.

## Decision

Classic by default; Coordinated = C3; Hunter-killer = H2; chosen at game
start, stored in the replay options and the score entry. Classic is the
golden-tested original (`tests/golden.test.js`), and the variant code sits
behind one branch each in `moveRobots()` and `eaten()`
(`src/engine/game.js`), inert in Classic. `tests/ai.test.js` pins every
rule above, including that Coordinated waits always end.

## Consequences

- The auto-bot (`-A`) is the original's and knows only Classic; in other
  modes it still plays, badly — documented, not fixed.
- The hint planner and preview use the engine's own `moveRobots()`, so
  they are exact in every mode.
