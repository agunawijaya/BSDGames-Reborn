# ADR quiz-001: Skip the `quiz` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`quiz`)

## Context

`quiz` is a data-driven trivia drill by Jim R. Oldroyd (The Instruction
Set) and Keith Gabryelski (Commodore Business Machines), first released
with BSD 4.3 (1991, per the [README](../../README.md);
[`about.md`](../about.md) gives "1991 / 1993"). Run with no arguments,
it lists its subjects; run as `quiz victim killer`, it prints a victim
and expects the killer, and `quiz killer victim` drills the same file
the other way round. A wrong answer earns `What?` and another try; an
empty line reveals the answer and counts as wrong. `-t` turns on
tutorial mode, in which 80% of picks return to questions already asked
but not yet answered; `-i` points it at another index file.

What made it matter is the design, not the play. All content lives in
plain text: an index file names each subject's data file and its
category titles, and each data file is colon-separated records. Any
category can be the question and any other the answer, so one file is
many drills. Answers are matched by `rxp.c`, a tiny pattern engine that
knows only alternation `|`, optional parts `{}` and delimiters `[]` —
just enough for one record to accept alternative and optional forms of
an answer. The format and
the engine are written up in [`architecture.md`](../architecture.md)
and [`lessons.md`](../lessons.md).

The content is the other half. The capture of the subject list
([`01-start.txt`](../../media/01-start.txt)) holds 32 subjects: world
capitals, presidents and sovereigns, chemical elements, Greek and
Latin, `ed` commands, Morse code, *Star Trek*, Middle-earth, sections
of a Uniform Criminal Code — and `victim killer`. The man page's only BUGS
entry is *"`quiz` is pretty cynical about certain subjects."* The first
triage (2026-09-25) proposed PORT, pairing it with `arithmetic` as a
drill engine; it scored `quiz` High for browser meaning, Medium for
interactive value and Low for historical value
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that reproduces the binary: the subject list,
two category pickers, the prompt loop, `-t` as a toggle, the score line,
and the bundled data files with `rxp` matching.

**Pros:**
- Small; the engine and format are fully specified in
  [`spec.md`](../spec.md) and [`architecture.md`](../architecture.md).
- Preserves the reversible-category idea exactly.

**Cons:**
- Shipping the files means shipping decades-old facts as questions, and
  deciding first what to do about the cynical subjects — the open
  question [`port-ideas.md`](../port-ideas.md) leaves unanswered.
- The page would be a plain text quiz; its interest is in how it is
  built, which a player never sees.

**Suitable when:** the project wants every binary runnable regardless of
what it adds.

### Option B — Reinterpretation: a flash-card study app

**Description:** The fullest version of [`port-ideas.md`](../port-ideas.md):
flip-card UI, SM-2 spaced repetition in place of tutorial mode, multiple
choice and letter hints, a web editor for subjects, Anki/CSV/JSON
import, shared class decks and leaderboards, with the colon format kept
as an import/export option.

**Pros:**
- A real, lasting use: anyone can study anything.
- Keeps the two things the port-ideas protect — the colon format and
  two-way drilling.

**Cons:**
- It is Anki or Quizlet, which the program's own
  [`lineage.md`](../lineage.md) names as its descendants; a newcomer
  with no hook.
- Decks, editors, sync and moderation of shared content are a product,
  not a preservation exhibit.

**Suitable when:** the project sets out to build study software, which
is not its mission.

### Option C — One drill engine shared with `arithmetic`

**Description:** The first triage's framing: one drill engine in which
`quiz` supplies file-based subjects and `arithmetic` a generated one.
`quiz` already ships `arithmetic answer` and `multiplication answer`
subjects of its own.

**Pros:**
- Removes the overlap the triage flagged; one cabinet for two programs.
- `quiz`'s tutorial bias and `arithmetic`'s penalty pool could be shown
  side by side.

**Cons:**
- Depends on an `arithmetic` port that is also not planned.
- Two thin drills do not make one strong exhibit.

**Suitable when:** a drill engine is being built anyway.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show the program in the hall as a glass case holding its own
output.

**Pros:**
- The subject list on green-bar paper shows the breadth and the humour
  of the data at a glance — better than one drill at a time.
- No need to rule on the cynical subjects or dated answers.
- Zero maintenance.

**Cons:**
- No running copy; the reversible drill is read about, not tried.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** a program's value is its design and its content,
not its play.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

What `quiz` teaches — separate content from code, make records
reversible, write a parser only as big as the format — is taught by its
canonical docs without running anything. What it *contains* is a
snapshot: which facts Unix users of its day thought worth drilling, and
what they found funny. A faithful port would have to curate that snapshot
before it could ship it; a modern study app would discard it and join a
crowded field. The glass case keeps the snapshot as it was, which is
what a museum is for.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `quiz` as a glass case in the Puzzle &
  Word Games row, with its `media/*.txt` output printed inside and a plaque
  linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `quiz-001`".

### Negative / Risks

- The data files themselves are not in this repository (the original
  source never is); the record holds their format, the subject list in
  the capture, and the upstream link in
  [`references.md`](../references.md).
- The morbid subjects are visible in the case's subject list; they are
  shown as the program shipped them, not endorsed.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the owner settles how the cynical subjects should be handled
(the question any port must answer first), if `arithmetic` is ever
ported and a shared drill engine would carry `quiz` cheaply, or if a
port idea emerges that shows the data files as a period artefact rather
than as another flash-card deck.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`port-ideas.md`](../port-ideas.md), [`manpage.md`](../manpage.md),
  [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
