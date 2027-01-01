# ADR arithmetic-001: Skip the `arithmetic` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `arithmetic` is now played in *Number Sprint*, copied from /usr/games Reborn into [`bsdgames/arithmetic/ports/reborn/`](../../../arithmetic/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`arithmetic`)

## Context

`arithmetic` is a command-line flash-card drill by Eamonn McManus of
Trinity College Dublin, first released with BSD 4.3 (1989, per the
[README](../../README.md); [`about.md`](../about.md) gives
"1989 / 1993"). It is one C file. It asks `3 + 4 =`, waits, and will not
move on until the answer is right. Wrong answers get `What?` and nothing
else — the program never reveals the answer. After every 20 problems it
prints the score, the total time and the average time per correct
answer, then waits for RETURN. Two flags set the whole difficulty: `-o`
picks operators from `+-x/` (repeat one to weight it) and `-r` sets the
range (default `+-` and 10).

What made it matter is one idea, and it is a good one. Every wrong
answer drops extra "tickets" for the numbers involved into a
per-operator, per-operand pool; `getrandom()` draws from
`maxval + penalty`, so a missed number comes back sooner; each time a
penalised number is drawn its ticket count drops, and at zero the entry
is freed. The man page says it best: *"Eventually it forgives and
forgets."* The source header notes that McManus wrote this version
without looking at the original's source, and lists the decay of
penalties as a deliberate difference. The mechanism is fully written up
in [`architecture.md`](../architecture.md) and
[`lessons.md`](../lessons.md) (lessons 1–2, `arithmetic.c:294-371`).

In 2026 the program's own docs name its descendants: Khan Academy
exercises, Anki and SuperMemo, and many math-drill apps
([`lineage.md`](../lineage.md)). Every feature listed in
[`port-ideas.md`](../port-ideas.md) — streaks, timed mode, leaderboards,
classroom rooms, SM-2 scheduling — is something those products already
ship. The first triage (2026-09-25) proposed PORT, grouping it with
`quiz` as a drill engine; it scored `arithmetic` High for browser
meaning but Medium for interactive value and Low for historical value,
and flagged `quiz` as an overlap
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that behaves exactly like the binary: a prompt,
a text field, `Right!` / `What?`, the 20-problem stats block, `-o` and
`-r` as settings, and the same penalty pool and decay.

**Pros:**
- Cheap (`progress.md` sizes it XS); the whole spec fits on one page
  of [`spec.md`](../spec.md).
- Keeps the tough-love rule and the adaptive pool exactly as written.

**Cons:**
- The pool is invisible while you play; a visitor sees a plain quiz and
  never learns why `4 - 4` keeps coming back.
- A faithful page adds nothing the canonical docs and a capture do not
  already show.

**Suitable when:** the project wants a running copy of every binary for
its own sake.

### Option B — Reinterpretation: a classroom drill trainer

**Description:** The fullest version of [`port-ideas.md`](../port-ideas.md):
big-button web keypad, Easy/Medium/Hard presets, a 60-second timed mode,
streaks, progressive operator unlocks, per-user mistake history, and a
classroom mode where a teacher hosts a room and students race on one
problem set.

**Pros:**
- A real audience (children, teachers) and a real use.
- Keeps the ask → answer → feedback loop the port-ideas call its core.

**Cons:**
- Enters a saturated market with no distinctive hook; it would be
  "just another math-drill app".
- The strongest item on the list, replacing the penalty list with
  SM-2, would delete the one thing that makes this program `arithmetic`.
- Accounts, rooms and sync are a product to maintain, not a preservation
  exhibit.

**Suitable when:** the project sets out to build educational software,
which is not its mission.

### Option C — One drill engine shared with `quiz`

**Description:** The first triage's framing taken seriously: a single
drill engine where `arithmetic` is a generated question source and
`quiz` supplies file-based ones. `quiz` already ships `arithmetic
answer` and `multiplication answer` subjects (see its
[subject list](../../../quiz/media/01-start.txt)).

**Pros:**
- Removes the overlap the triage found; one cabinet, two programs.
- The penalty pool and `quiz`'s tutorial bias could be compared side by
  side.

**Cons:**
- Tied to a `quiz` port that is also not planned.
- Two thin programs do not add up to one strong exhibit.

**Suitable when:** a drill engine is being built anyway.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show the program in the hall as a glass case holding its own
output.

**Pros:**
- Honest about what the program offers a 2026 visitor.
- The captures say more than a remake would: six guesses at `4 - 4`
  (`7`, `1`, `9`, `2`, `3`, `4`), six `What?`s, and never the answer.
- Zero maintenance; porter attention goes to games with a play loop.

**Cons:**
- No running copy in the project; the adaptive pool is read about, not
  felt.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the program's value is an idea that documentation
teaches better than play.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`arithmetic` is worth keeping for about eighty lines of C: a weighted
pool that remembers mistakes and forgets them as they are practised.
That idea is already taught in full by the canonical docs, and it is
the idea — not the prompt — that deserves preserving. A faithful port
hides it behind a text field; a modern trainer would have to compete
with Khan Academy and Anki and, by its own brainstorm, would swap the
pool for SM-2. Neither is a better exhibit than the docs plus a glass
case showing the program refusing to tell you that `4 - 4` is `0`.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `arithmetic` as a glass case in the Puzzle &
  Word Games row, with its `media/*.txt` output printed inside and a
  plaque linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `arithmetic-001`".

### Negative / Risks

- No playable `arithmetic` anywhere in the project.
- `03-gameover.txt` is a longer run of wrong guesses, not the score
  screen its file name suggests; the case shows what the capture holds.
  The `about.md` caption that called it the score screen was corrected
  on 2026-09-26.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if a port idea makes the penalty pool itself visible and
playable (the one thing Options A and B leave hidden), if `quiz` is ever
ported and a shared drill engine would carry `arithmetic` for free, or if
the project's audience shifts toward classroom use.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
