# ADR factor-001: Skip the `factor` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `factor` is now played in *Number Sprint*, copied from /usr/games Reborn into [`bsdgames/arithmetic/ports/reborn/`](../../../arithmetic/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`factor`)

## Context

`factor` is Landon Curt Noll's prime factoriser, first released with
4.3BSD-Reno in 1989 (per the [README](../../README.md)). It takes
integers as arguments, or one per line on standard input, and prints
each one followed by its prime factors in ascending order, repeated by
multiplicity: `factor 60` prints `60: 2 2 3 5`. That line is the whole
interface. There are no options; the only knob is the build-time
`HAVE_OPENSSL` flag ([`manpage.md`](../manpage.md)). The project's
heritage notes list it among the "small non-game utilities that
traditionally shipped with the package"
([`heritage.md`](../../../../docs/heritage.md)).

What made it matter is a sizing argument. The prime table holds every
prime up to 65537, and because 65537² > 2³² − 1, trial division against
that table alone factors any 32-bit integer completely, with no
primality test at all (`factor.c:96-98`,
[`architecture.md`](../architecture.md)). The same C file (359 lines per
the architecture table; [`about.md`](../about.md) says "under 400")
compiles against native `long` values or OpenSSL bignums through a few
macros, and the OpenSSL build adds a Pollard p−1 attack on whatever
trial division leaves behind ([`lessons.md`](../lessons.md), lessons
1–3). Noll signed the source as a prime hunter:
`chongo <for a good prime call: 391581 * 2^216193 - 1> /\oo/\`.
The table is shared with his other program, `primes`: the repo's
capture script builds `factor` from `primes/pr_tbl.c`.

In 2026 the program has no play loop; its own docs say the "challenge
is entirely determined by the input number". Its descendants are named
in [`lineage.md`](../lineage.md): online prime-factor calculators
(WolframAlpha, factorization.info) and browser factor-tree
visualisations. The first triage (2026-09-25) scored it Medium for
browser meaning, interactive value and history, noted the overlap with
`primes`, and proposed the *Terminal Toybox* bundle
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page with a prompt: type numbers, get
`n: p p p` lines, trial division against the 65537 table, the two
error messages, and a BigInt Pollard p−1 standing in for the OpenSSL
build.

**Pros:**
- Cheap (`progress.md` sizes it XS) and fully deterministic;
  [`test-scenarios.md`](../test-scenarios.md) already lists the golden
  cases (`60`, `97`, `64`, stdin, a negative, `0`, `2147483647`).

**Cons:**
- The page is one text field and one line of output; it shows nothing
  the capture does not.
- Faithful quirks do not translate: input `0` makes the original exit
  silently, which has no meaning in a page that stays open.
- The 32-bit limit that makes the table argument true looks like an
  arbitrary cap to a visitor who can type thirty digits.

**Suitable when:** the project wants a running copy of every binary
for its own sake.

### Option B — Reinterpretation: an animated factor tree with a trial-division stepper

**Description:** The strongest items in [`port-ideas.md`](../port-ideas.md)
combined: the factorisation drawn as a branching tree, a step mode
that advances one candidate prime and remainder per key press, and an
educational mode that explains why 65537 is the table limit.

**Pros:**
- The only version that makes the algorithm visible instead of just
  its answer.
- The educational mode would teach the sizing argument directly.

**Cons:**
- `lineage.md` already lists browser factor-tree visualisations and
  online calculators as descendants; there is no distinctive hook.
- Stepping is lively for `1234567890` (six factors) and a long walk
  with nothing to see for a large prime, which is the hardest case.
- The same brainstorm pushes toward big-int by default and Pollard rho,
  ECM or GNFS — a factoring engine that deletes the 32-bit design the
  exhibit would be about.

**Suitable when:** the project decides to build math-education tools.

### Option C — The first triage's *Terminal Toybox* bundle

**Description:** One small shell, shown as a cocktail-table cabinet,
where nine stream utilities run and pipe into each other; `factor`
would sit beside `primes` and run `primes 2 100 | xargs -n1 factor`
from primes' own [how-to-play](../../../primes/docs/how-to-play.md).

**Pros:**
- Puts `factor` in its natural habitat, a pipeline.
- Shows `factor` and `primes` as the pair they are.

**Cons:**
- A shell with pipes, `xargs` and nine faithful programs is a small
  Unix emulator; the emulator, not `factor`, becomes the exhibit.
- The owner superseded it on 2026-09-26.

**Suitable when:** the project wants a teaching shell for pipelines.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `factor` as a glass case holding its own output.

**Pros:**
- The captures say it plainly: `60: 2 2 3 5`,
  `1234567890: 2 3 3 5 3607 3803`, `97: 97`.
- The docs already teach the table sizing, the macro backends and the
  graceful degradation, with `file:line` references.
- Zero maintenance.

**Cons:**
- No visitor can try a number of their own.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the program's value is an idea that documentation
teaches better than a text field.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`factor` is worth keeping for one inequality — 65537² > 2³² − 1 — and a
compile-time switch between two arithmetic backends. Both live in the
1989 source and are explained in `architecture.md` and `lessons.md`. A
faithful page turns it into a calculator, the least distinctive thing a
web page can be. The reinterpretation that shows the algorithm joins a
crowded shelf of factor-tree tools, and its own brainstorm drifts to
bignums and modern algorithms, which would remove the 32-bit constraint
that makes the table argument true. The Toybox honours the pipeline but
has to build a shell to do it. Under glass, next to `primes`, the
program keeps its shape: a number, a colon, and its primes.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `factor` as a glass case in the Math / Number
  Utilities row, printing its `media/*.txt` output (the first
  capture, `60: 2 2 3 5`) with a plaque that links to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `factor-001`".

### Negative / Risks

- No running `factor` anywhere in the project.
- With all four of its programs skipped, the Math / Number Utilities
  zone has no playable cabinet; its whole row is glass cases.
- Two doc errors were corrected on 2026-09-26: the `about.md` caption
  for `03-large` read "A prime near the 32-bit limit" for a capture of
  `factor 97`, and the factor docs placed the prime table in a
  build-generated `primes.h`. The table is the static array in
  `primes/pr_tbl.c`, linked into `factor` by its Makefiles.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if `primes` is ever ported (a shared prime workbench would
carry `factor` almost for free: same author, same table), if the
project adopts a teaching shell and the Toybox returns, or if a port
idea makes the table-limit argument itself something a visitor plays
with rather than reads.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`test-scenarios.md`](../test-scenarios.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
