# ADR primes-001: Skip the `primes` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `primes` is now played in *Number Sprint*, copied from /usr/games Reborn into [`bsdgames/arithmetic/ports/reborn/`](../../../arithmetic/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`primes`)

## Context

`primes` is Landon Curt Noll's prime generator, the companion to his
`factor`, first released with 4.3BSD-Reno in 1989 (per the
[README](../../README.md)). `primes start stop` prints every prime `p`
with `start ≤ p < stop`, one per line, ascending. With no arguments it
reads `start` from standard input and runs on to the default `stop`,
4294967295 ([`manpage.md`](../manpage.md)). There is nothing else to
it: no options, no state, no randomness.

What made it matter is how it sieves in fixed memory. `primes.c`
(340 lines per [`architecture.md`](../architecture.md)) sieves odd
numbers one window at a time and reuses the same `table[]`, so a range
near 2³² costs no more memory than a range near 100. Each window starts
as a `memcpy` of a pre-computed wheel that already marks the multiples
of 3, 5, 7, 11 and 13; only primes from 17 upward are sieved in the loop.
Candidates up to 65537 are printed straight from the prime table in
`pr_tbl.c` — the same table `factor` uses
([`lessons.md`](../lessons.md), lessons 1–3, `primes.c:221-332`). The
source carries its own sanity check, 664,579 primes below 10⁷
(`primes.c:63`), and the man page's BUGS section says only: "`primes`
won't get you a world record."

The three captures of the real binary show something without trying:
`primes 2 100` prints 25 primes, `primes 1000 1100` prints 16, and
`primes 1000000 1000100` prints 6. Primes thin out as numbers grow, and
the capture files show it by their length alone.

In 2026 the output is still a column of numbers. The descendants named
in [`lineage.md`](../lineage.md) — online prime generators, educational
tools that visualise the Sieve of Eratosthenes, Project Euler — cover
both the utility and the lesson. The first triage (2026-09-25) scored
it Medium for browser meaning, interactive value and history, noted
the overlap with `factor` (same author, same math), and proposed the
*Terminal Toybox* bundle
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that takes `start` and `stop` and prints the
same column, using the same segmented sieve, wheel and table bootstrap,
with the 4294967295 cap and the original error messages.

**Pros:**
- Cheap (`progress.md` sizes it XS) and deterministic; the source's own
  664,579 count is a golden test ready to use.

**Cons:**
- A scrolling column is the least interesting view of a sieve; the
  technique that makes `primes` good is invisible in its output.
- A run without `stop` goes all the way to 2³² − 1, which
  [`how-to-play.md`](../how-to-play.md) calls "long-running"; in a page
  that is a frozen tab or a lot of work to make it stream politely.

**Suitable when:** the project wants a running copy of every binary
for its own sake.

### Option B — Reinterpretation: an animated segmented-sieve explorer

**Description:** The strongest items in [`port-ideas.md`](../port-ideas.md)
combined: a slider-controlled range with an animated sieve and a live
count, an educational mode that steps window by window, and a
prime-density heatmap with twin primes and gaps highlighted.

**Pros:**
- Of all four Math / Number programs, this one has the most honest
  visual: windows, a wheel copied into place, survivors printed.
- The heatmap would show what the captures only hint at (25 → 16 → 6).

**Cons:**
- `lineage.md` already lists sieve visualisers as descendants; the
  textbook sieve animation is one of the most common algorithm demos.
- To stand out it would have to show `primes`' own tricks (the wheel
  `memcpy`, the table bootstrap, window reuse), which is a design
  project far larger than an XS utility.
- The same brainstorm asks for big integers, multi-threading and 64-bit
  ranges, which would replace the 32-bit design it is meant to show.

**Suitable when:** the project commits to algorithm-visualisation
exhibits as a genre of its own.

### Option C — The first triage's *Terminal Toybox* bundle

**Description:** One small shell, shown as a cocktail-table cabinet,
where nine stream utilities run and pipe into each other; `primes`
would head pipelines such as `primes 2 100 | xargs -n1 factor` and
`primes 2 1000000 | wc -l` from its own how-to-play.

**Pros:**
- `primes` is a stream source; a pipe is where it makes sense.
- It would stand next to `factor`, its partner.

**Cons:**
- Those pipelines also need `xargs`, `wc` and `shuf`: a shell plus
  core utilities, not a cabinet. The emulator becomes the exhibit.
- The owner superseded it on 2026-09-26.

**Suitable when:** the project wants a teaching shell for pipelines.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `primes` as a glass case holding its own output.

**Pros:**
- The docs already explain the segmented sieve, the wheel and the
  bootstrap with `file:line` references.
- It sits under glass beside `factor`: one author, one table, two cases.
- Zero maintenance.

**Cons:**
- No running copy in the project.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the program's value is an algorithm that
documentation teaches better than its output does.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

What `primes` teaches is how to sieve to 2³² in constant memory: a
window reused, a wheel copied in with `memcpy`, a table to start from,
and a count to check against. None of that shows in a faithful port,
whose output is a column of numbers. The sieve explorer could show it,
but only as a fresh design in a well-worn genre, and its own brainstorm
would trade the 32-bit design for big integers. The Toybox would give
`primes` its pipelines and require a shell to do it. Under glass, the
program keeps its modest claim: correct primes, no world record.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `primes` as a glass case in the Math / Number
  Utilities row, beside `factor`, printing its `media/*.txt`
  output (the first capture, the 25 primes below 100) with a plaque that
  links to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `primes-001`".

### Negative / Risks

- No running `primes` anywhere in the project.
- The case prints only the first capture; the thinning from 25 to 16 to
  6 is visible only to readers of `about.md`'s screenshots.
- The docs disagreed on the stdin limit, the range rule and the smallest
  `stop`. All three were settled from `primes.c` and a build of it, and
  corrected on 2026-09-26: a stdin line holds at most 98 characters plus
  the newline (the original man page's 255 stays verbatim in the mirror,
  with an annotation); `start == stop` is accepted and prints nothing;
  and `stop <= 2`, not 3, is what prints nothing.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the project takes up algorithm visualisation as a genre
(`primes` would be its first candidate, with `factor` following), if a
teaching shell brings the Toybox back, or if the hall gains a live
terminal for its glass cases.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`manpage.md`](../manpage.md), [`media/`](../../media/).
- Sibling: [ADR factor-001](../../../factor/docs/decisions/factor-001-skip-port.md).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
