# ADR random-001: Skip the `random` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`random`)

## Context

`random` is a line sampler by Guy Harris (Network Appliance Corp.),
first released with 4.4BSD-Lite in 1994 (per the
[README](../../README.md)). It reads standard input and copies each line
to standard output with probability 1/*denominator* (default 2). With
`-e` it reads and writes nothing and simply exits with a random status
from 0 to *denominator* − 1; `-r` makes the output unbuffered. The man
page's example shows what `-e` is for:
`random -e 5 && echo success || echo failure`
([`manpage.md`](../manpage.md)).

What made it matter is how small a useful tool can be. `random.c` is
158 lines ([`architecture.md`](../architecture.md)). It never stores a
line: it copies characters one at a time while a single boolean,
`selected`, decides whether the current line is being kept, and draws a
new value at every newline, so it samples a multi-gigabyte log in
constant memory. It seeds once from microseconds, seconds and the
process ID, so two runs started in the same second are unlikely to match
([`lessons.md`](../lessons.md), lessons 1–4, `random.c:114-146`). Every
line is an independent coin flip — a Bernoulli filter, not a
"give me exactly N lines" sampler, which [`about.md`](../about.md)
lists as the thing users most often get wrong.

The captures of the real binary make that concrete. `random 2` over
five words kept three (`beta`, `gamma`, `delta`); `random 5` over eight
words kept none, and `02-example.txt` is an empty file — a correct
result, since each line had a 4-in-5 chance of being dropped (all eight
are dropped in about one run in six). `random -e 5` exited with status 0. Because
the seed comes from the clock and the PID, none of these can be
replayed ([`spec.md`](../spec.md)).

In 2026 `random` means something only between other commands: it
needs a stream coming in and a shell reading its exit status. A browser
tab has neither. Its descendants, named in
[`lineage.md`](../lineage.md), are `shuf`, reservoir-sampling libraries
and log samplers. The first triage (2026-09-25) scored it Medium for
browser meaning and Low for interactive and historical value, and
proposed the *Terminal Toybox* bundle
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A text area for input, a denominator field, the
surviving lines below, and an `-e` button that shows the exit status as
a number, using the exact selection rule from `spec.md`.

**Pros:**
- Tiny (`progress.md` sizes it XS); the rule is one line of arithmetic.

**Cons:**
- It cannot be checked against the binary: the output is random by
  design and the original seed cannot be reproduced.
- Without a pipe and a shell, `-e` becomes a dice roller and the filter
  a coin flipper; the context that made them useful is gone.

**Suitable when:** the project wants a running copy of every binary
for its own sake.

### Option B — Reinterpretation: a sampling playground

**Description:** The fullest version of [`port-ideas.md`](../port-ideas.md):
paste a list, drag a denominator slider and watch which lines survive,
switch between Bernoulli, reservoir, shuffle and stratified presets,
and fix a `--seed` so a sample can be reproduced.

**Pros:**
- Makes the Bernoulli-versus-fixed-size difference visible, which is
  the misunderstanding `about.md` records.
- A seed would solve the replay problem the original has.

**Cons:**
- Most of the presets are other programs' behaviour (`shuf`, reservoir
  sampling); the playground would mostly show what `random` is not.
- The part that is `random` is one comparison per line.
- The brainstorm leaves its audience open (its own question:
  "data scientists, educators, or casual users?").

**Suitable when:** the project builds probability or data-teaching
tools.

### Option C — The first triage's *Terminal Toybox* bundle

**Description:** One small shell, shown as a cocktail-table cabinet,
where nine stream utilities run and pipe into each other;
`cat big.log | random 1000` and `random -e 3 && … || …` would work
as intended.

**Pros:**
- Of the nine, `random` needs this habitat most; its plaque says it is
  meaningful only between other commands.

**Cons:**
- To give `random` its context you have to build the context — pipes,
  exit statuses, `&&` and `||`. That is the project; `random` would be
  158 lines of it.
- The owner superseded it on 2026-09-26.

**Suitable when:** the project wants a teaching shell for pipelines.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `random` as a glass case holding its own output.

**Pros:**
- The docs already teach the seeding, the constant-memory stream and
  the one-boolean state machine, with `file:line` references.
- The captures are honest records of chance, the empty one included.
- Zero maintenance.

**Cons:**
- No running copy; the case holds one frozen roll.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** a program only makes sense inside an environment the
project is not going to build.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`random` is the clearest case of the four Math / Number programs: all
of its meaning comes from its neighbours in a pipeline or a shell
script. A faithful page takes those away and leaves a coin flip; the
sampling playground surrounds that coin flip with other people's
algorithms; the Toybox is the only honest home for it but means
building a shell first. What deserves
keeping — seeding from the clock and the PID, sampling a stream in
constant memory with one boolean — is already written up in
`lessons.md`, and the three captures show the rest: three lines kept,
then none, then an exit status.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `random` as a glass case in the Math / Number
  Utilities row, printing its `media/*.txt` output (the first
  capture: `beta`, `gamma`, `delta`) with a plaque that links to this
  ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `random-001`".

### Negative / Risks

- No running `random` anywhere in the project.
- The printout is one roll, frozen; a visitor may read it as fixed
  output. The `-e` mode does not appear in the case at all.
- `02-example.txt` is zero bytes, a true result. Since 2026-09-26 its
  `about.md` caption says the run kept no lines and that each capture
  is a single roll. The hall shows no caption, though, so it would print
  an unexplained blank sheet if it ever displayed that capture.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the Toybox or any teaching shell returns — `random` is the
first program it should carry — or if the hall gains a live terminal in
which a glass case can run a pipeline.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`spec.md`](../spec.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
