# ADR ppt-001: Skip the `ppt` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `ppt` is now played in *Dits & Daws*, copied from /usr/games Reborn into [`bsdgames/morse/ports/reborn/`](../../../morse/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`ppt`)

## Context

`ppt` prints text as punched paper tape and, with `-d`, reads that tape
back into text ([README](../../README.md)). Its author is unknown; the
source carries the Regents of the University of California copyright,
and it shipped in 4.3BSD in 1988 ([`about.md`](../about.md),
[`references.md`](../references.md)). It is one C file, `ppt.c` (about
180 lines), whose encode and decode logic fits in about 50. It shares a
man page with `bcd` and `morse`, which cites ECMA-10, the standard for
data interchange on punched tape ([`manpage.md`](../manpage.md)).

The format is the whole program. Each byte becomes one row, 11
characters wide: `|`, the eight bits from 7 down to 0 with `o` for a
set bit and a space for a clear one, a feed hole `.`, and `|`, all
between two `___________` edges. The capture of `ppt HI`
([`01-command.txt`](../../media/01-command.txt)):

```
___________
| o  o.   |
| o  o.  o|
___________
```

The feed hole sits between bit 3 and bit 2 — five bits to its left,
three to its right, the asymmetry of real 8-bit tape. It is also the
decoder's sync mark: `getppt()` finds the `.` and reads the positions
around it (`ppt.c:152-179`, [`lessons.md`](../lessons.md)). Rows are
bytes, not characters: the stdin capture
([`02-example.txt`](../../media/02-example.txt)) spells T, A, P, E and
then a fifth row for the newline, which `ppt HI` does not print. And
the program reads its own output — `ppt | ppt -d` returns the original
text, as [`03-decode.txt`](../../media/03-decode.txt) shows with
`TEST`.

The first triage (2026-09-25) scored `ppt` High for browser meaning and
visual value and Medium for history, listed `bcd` and `morse` as its
encoder family, and proposed PORT with `banner`, `bcd` and `morse` as
four "text into an obsolete medium" toys
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page with an encode box and a decode box that
produces the same rows, edges and feed holes, and decodes them back.
This is what the first triage's PORT proposal would have produced.

**Pros:**
- Small (`progress.md` sizes it XS); the round-trip property is a free
  test.
- An 11-character tape fits any screen.

**Cons:**
- The round trip is a property of two processes in a pipeline; on one
  page it becomes "type text, get the same text back", a proof rather
  than an experience.
- Encoding is type once and look, which the capture already shows.

**Suitable when:** the project wants a running copy of every binary for
its own sake.

### Option B — Reinterpretation: an interactive tape bench

**Description:** The strongest items in
[`port-ideas.md`](../port-ideas.md): a reel that unwinds as you type, a
tape editor where clicking a hole flips a bit and changes the
character, reader noise during decode, 5- and 7-track modes, and
decoding a photo of real tape.

**Pros:**
- The click-a-hole editor would be the best bit-level teaching toy in
  the whole encoder family: the byte is literally visible.
- Keeps the row format and the round trip, as port-ideas asks.

**Cons:**
- Most of it is new: the original is an 8-bit filter with no reel,
  sound, editor or other widths, and decoding photographs is a project
  of its own.
- Its [`lineage.md`](../lineage.md) already lists binary visualisers
  and bit-teaching tools as descendants; the bench would join them.

**Suitable when:** the project wants an interactive lesson on bits and
bytes.

### Option C — One encoder bench for `banner`, `bcd`, `ppt` and `morse`

**Description:** One page that shows a message as giant letters, a
punched card, paper tape and Morse at once — the "full retro toolkit"
[`how-to-play.md`](../how-to-play.md) suggests.

**Pros:**
- `ppt` next to `bcd` teaches a real difference: the card encodes
  characters in a code of its own, the tape shows raw bytes.
- One cabinet instead of four thin ones.

**Cons:**
- All four programs are now not planned; the bench would be a new
  product built on four skipped ports.

**Suitable when:** a shared "obsolete media" exhibit is being built
anyway.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `ppt` in the hall as a glass case holding its own tape.

**Pros:**
- The capture is a complete lesson: read two rows through the glass and
  you have read binary ASCII.
- The feed-hole sync and the round trip are already written up in
  [`lessons.md`](../lessons.md) and [`architecture.md`](../architecture.md).
- Zero maintenance; porter attention goes to games with a play loop.

**Cons:**
- No running copy; a visitor cannot decode a tape of their own.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the output teaches everything and the interaction
adds nothing.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`ppt`'s strength is also why it makes a thin program: its output needs
no machine to be understood. Every row is a byte a visitor can read off
the glass, and the capture holds the whole format. The program's
cleverest part, decoding its own tape, only means something between two
`ppt` processes in a Unix pipeline; a web page can imitate that, but it
has no need of it. The tape bench is the one reinterpretation with real
teaching value, and it is a new bit visualiser rather than `ppt`.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `ppt` as a glass case in the Display Toys row, with its `media/*.txt` output printed inside and a
  plaque linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `ppt-001`".

### Negative / Risks

- No playable `ppt` anywhere in the project.
- The record disagreed with itself about the feed hole and the row
  width; corrected on 2026-09-26 against `ppt.c` and the binary's
  output. `spec.md`, `notes.md` and the game `AGENTS.md` now put the
  feed hole between bits 3 and 2, and `how-to-play.md` now gives the
  row as 11 characters and shows the real `ppt HI` output.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the project adds a lesson on bits and bytes under
`docs/learning/`, where the tape editor of Option B would teach
something prose cannot; or if an encoder bench for `banner`, `bcd`,
`ppt` and `morse` is ever built for other reasons.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`spec.md`](../spec.md), [`manpage.md`](../manpage.md),
  [`port-ideas.md`](../port-ideas.md), [`lineage.md`](../lineage.md),
  [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
