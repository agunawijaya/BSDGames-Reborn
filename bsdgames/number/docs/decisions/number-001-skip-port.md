# ADR number-001: Skip the `number` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `number` is now played in *Number Sprint*, copied from /usr/games Reborn into [`bsdgames/arithmetic/ports/reborn/`](../../../arithmetic/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`number`)

## Context

`number` spells decimal numbers out in English. Its author is unknown;
the copyright belongs to the Regents of the University of California,
and it first shipped with 4.3BSD in 1988 (per the
[README](../../README.md)). It reads numbers from its arguments or from
standard input, up to 65 digits before and after the decimal point,
prefixes negatives with `minus`, and names fractions with ordinal
suffixes (`tenths`, `hundredths`). One flag, `-l`, changes the output
layout. [`about.md`](../about.md) says it was often used to write out
amounts on cheques and invoices.

What made it matter is how little it needs. `number.c` is 314 lines
([`architecture.md`](../architecture.md); `about.md` says "about 300").
Three string tables carry the vocabulary: `name1` for 0–19, `name2` for
the tens, `name3` for the scale names from `hundred` up to
`vigintillion`. The number is cut into three-digit groups, one helper
spells each group, and the scale name is appended; a `singular` flag
lets `pfract()` choose `tenth` or `tenths`
([`lessons.md`](../lessons.md), lessons 1–4, `number.c:57-77`,
`number.c:199-307`). The table reaches 10⁶³, further than the 65-digit
limit strictly needs.

The captures of the real binary showed something the prose did not. By
default the output breaks across lines: `number 12345` prints
`twelve thousand.` and `three hundred forty-five.` on two lines, and
`number 3.14` prints `three.`, `and`, `fourteen.`, `hundredths.` on
four. Only `number -l 12345` gives `twelve thousand three hundred
forty-five` on one line. That is why the flag is called `-l`. The docs
(`about.md`, [`how-to-play.md`](../how-to-play.md),
[`test-scenarios.md`](../test-scenarios.md)) described the default as one
sentence, e.g. `three and fourteen hundredths.`, until they were
corrected on 2026-09-26.

In 2026 `number` is a pipe filter with no play loop. Its descendants,
named in [`lineage.md`](../lineage.md), are cheque-printing libraries,
browser "number to words" converters and programming exercises. The
first triage (2026-09-25) scored it Medium for browser meaning and Low
for interactive and historical value, noted the overlap with
`countmail` (number words), and proposed the *Terminal Toybox* bundle
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** An input line that prints exactly what the binary
prints, in both layouts, with the 65-digit limit, `minus`, fractions and
the original error handling.

**Pros:**
- Cheap (`progress.md` sizes it XS) and deterministic; the three
  captures are ready-made golden output.

**Cons:**
- Nothing to play: type digits, read words.
- Fidelity was not settled when this was decided. The docs and the
  captured binary disagreed about the default layout, so a faithful port
  would first have had to correct its own canonical docs.
- It would be one more number-to-words converter.

**Suitable when:** the project wants a running copy of every binary
for its own sake.

### Option B — Reinterpretation: a talking, multilingual number speller

**Description:** The fullest version of [`port-ideas.md`](../port-ideas.md):
a web page that reads the number aloud with the Web Speech API,
localised into Spanish, French and Indonesian, with a cheque mode
(`$123.45` → `… dollars and forty-five cents`) and a range mode.

**Pros:**
- The only version with a sensory hook: you hear the number.
- The cheque mode revisits the use `about.md` gives for the program's
  era.

**Cons:**
- The speaking would be the browser's speech engine, not `number`.
- Every language has its own grammar for numbers, so a multilingual
  speller replaces the three English tables — the one thing worth
  teaching — with a rule set per language.
- Cheque and currency wording is what the libraries in `lineage.md`
  already do; there is still no play loop.

**Suitable when:** the project builds localisation or accessibility
tools.

### Option C — The first triage's *Terminal Toybox* bundle

**Description:** One small shell, shown as a cocktail-table cabinet,
where nine stream utilities run and pipe into each other; `number`
would end pipelines, as in `echo 2024 | number` from its own
how-to-play.

**Pros:**
- `number` is at its best at the end of a pipe, and `-l` exists for
  exactly that.

**Cons:**
- A shell with pipes and nine faithful programs is a small Unix
  emulator; the emulator becomes the exhibit.
- Its natural partner in number words, `countmail`, counts a local mail
  spool that a browser does not have (the triage scores it Total Unix
  dependence).
- The owner superseded it on 2026-09-26.

**Suitable when:** the project wants a teaching shell for pipelines.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `number` as a glass case holding its own output.

**Pros:**
- The capture is a better exhibit than a converter: `twelve thousand.`
  on one line, `three hundred forty-five.` on the next, and a visitor
  sees why `-l` was needed.
- The docs already teach the three-table decomposition and the grammar
  flag, with `file:line` references.
- Zero maintenance.

**Cons:**
- No running copy in the project.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the program's value is a technique that
documentation teaches better than an input field.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`number` is a lesson in lookup tables: three arrays and a three-digit
helper cover English from `one` to `vigintillion`. That lesson is in
`lessons.md` with line references, and no port option keeps it in view.
A faithful page reduces it to an input field in a crowded genre; the
talking, multilingual speller swaps the English tables for a
localisation engine and borrows its voice from the browser. The
Toybox would give it the pipe it was written for, at the cost of a
whole shell. The glass case shows the one thing the docs used to get
wrong: the original speaks in fragments, one group per line.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `number` as a glass case in the Math / Number
  Utilities row, printing its `media/*.txt` output (the first
  capture, `twelve thousand.` / `three hundred forty-five.`) with a
  plaque that links to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `number-001`".

### Negative / Risks

- No running `number` anywhere in the project.
- The canonical docs described the default output as one sentence, and
  two `about.md` captions missed their images (`02-example` holds
  `number -l 12345`, `03-large` holds `number 3.14`). Both were corrected
  on 2026-09-26 against `number.c` and a build of it, so the case and the
  docs now agree.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the Toybox or any teaching shell returns (`number` is a
natural last stage of a pipeline), if a localisation idea finds a hook
that keeps the table-driven design visible, or if a capture from
another build shows the one-sentence default the docs once described.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`how-to-play.md`](../how-to-play.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
