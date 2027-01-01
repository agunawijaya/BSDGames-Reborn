# ADR bcd-001: Skip the `bcd` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `bcd` is now played in *Dits & Daws*, copied from /usr/games Reborn into [`bsdgames/morse/ports/reborn/`](../../../morse/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`bcd`)

## Context

`bcd` prints a line of text as an ASCII-art IBM punched card: a border,
the text along the top edge, then twelve rows in which a punched
position prints `]` and an unpunched one prints its row label
([`about.md`](../about.md), [`spec.md`](../spec.md)). Steve Hayman of
Indiana University wrote it; it shipped in 4.3BSD-Reno in 1989
([README](../../README.md)). It is one C file, `bcd.c` (about 224
lines), with no flags: each argument becomes one card, otherwise each
line of standard input does. Input is uppercased and cut to 48 columns.

What made it matter is that the card is legible. The whole encoding is
`holes[256]`, a 512-byte table of 12-bit patterns in which a set bit is
a hole, and the rows are labelled by `rowchars[] = "   123456789"`:
three blank-labelled rows on top, the digits below
([`architecture.md`](../architecture.md)). The capture of `HELLO`
([`01-command.txt`](../../media/01-command.txt)) shows the result:
every letter is exactly two holes, one in the top three rows and one in
the digit rows — H is the first row and 8, E the first row and 5, L the
second row and 3, O the second row and 6. A patient reader can learn to
read the card by eye. The table has a history, too: Hayman wrote the
program from the man page alone and deduced the table by feeding
characters through the older binary, and in 1993 Dyane Bruce corrected
four errors in it, among them `Q` and `R` sharing one code
([`about.md`](../about.md), `bcd.c:67-76`). The `bcd` in BSDGames is
therefore already a reconstruction of an earlier program.

It arrived as punched cards were disappearing from daily computing, and
its own limits are on record: the man page cites ISO 1682:1973 for
80-column cards, yet the program prints 48 columns and truncates
silently ([`manpage.md`](../manpage.md)). The root
[`AGENTS.md`](../../../../AGENTS.md) §5 uses `bcd` as its example of
reinterpretation — "a modern receipt-printer visualiser, ANSI art
generator, or QR code" — so this ADR gives those ideas a hearing. The
first triage (2026-09-25) scored `bcd` High for browser meaning and
visual value and Medium for history, and proposed PORT with `banner`,
`ppt` and `morse` as four "text into an obsolete medium" toys
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page that prints the same 48-column card from the
same (corrected) table, uppercases input, and makes one card per word
or line. This is what the first triage's PORT proposal would have
produced.

**Pros:**
- Small (`progress.md` sizes it XS) and deterministic; the captures are
  ready-made golden tests.
- A 50-character-wide card fits any screen.

**Cons:**
- The interaction is type once and look; the capture already shows it.
- "Faithful" is ambiguous: faithful to `bcd` means 48 columns, faithful
  to the card the man page cites means 80 — the open question in
  [`port-ideas.md`](../port-ideas.md) has no answer that is both.

**Suitable when:** the project wants a running copy of every binary for
its own sake.

### Option B — Reinterpretation: a keypunch-and-reader simulator

**Description:** The strongest reading of
[`port-ideas.md`](../port-ideas.md): the card is punched column by
column as you type, cards stack into a deck, a virtual reader feeds
them row by row, with an 80-column mode, an EBCDIC/ASCII toggle and SVG
export.

**Pros:**
- The best teaching toy the idea allows: the zone-and-digit code
  appears as it is made.
- A plausible audience of history educators and retro-computing fans.

**Cons:**
- Almost every feature is new: `bcd` never had 80 columns, EBCDIC, a
  deck or a reader. It would simulate IBM equipment, not `bcd`.
- Its [`lineage.md`](../lineage.md) already lists SVG punch-card
  generators and museum demos of data storage as descendants.

**Suitable when:** an educator or museum partner asks for an
interactive card lesson.

### Option C — AGENTS.md §5's reinterpretations

**Description:** Keep the idea "text into another medium" but target a
modern one: a receipt-printer visualiser, an ANSI art generator, or a
QR code.

**Pros:**
- Each produces something people use today.
- The repo's own guidance named them.

**Cons:**
- A receipt printer swaps one paper medium for another and loses the
  hole code, the only thing `bcd` has; it is closer to `banner`.
- An ANSI art generator is what `banner` and its descendants `figlet`
  and `toilet` already are.
- A QR code is read by machines; `bcd`'s card is the opposite, a code a
  person can learn to read.
- All three keep the name and drop the card; `dm-001` already ruled
  that such reinterpretations belong in their own repository.

**Suitable when:** someone wants a new tool inspired by `bcd`, as an
independent project.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `bcd` in the hall as a glass case holding its own cards.

**Pros:**
- The capture is the exhibit: a card with `HELLO` punched in it,
  readable through the glass.
- The table's story — reverse-engineered, corrected in 1993 — is
  already told in the canonical docs.
- Zero maintenance; porter attention goes to games with a play loop.

**Cons:**
- No running copy; a visitor cannot punch their own name.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** the medium itself is the point and the program adds
no play.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

`bcd`'s content is a table and the story of how it was rebuilt; its
interaction is typing one word. The table and its story are already in
the canonical docs, and the card they produce is shown whole in the
case. Every reinterpretation examined either becomes a simulator of
equipment `bcd` never modelled (Option B) or keeps the name and throws
the card away (Option C). AGENTS.md §5's rule — reinterpret where the
original is obsolete — still stands for ports that happen; for `bcd`
the obsolete medium *is* the point, and a glass case shows it
unaltered.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `bcd` as a glass case in the Display Toys row, with its `media/*.txt` output printed inside and a
  plaque linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `bcd-001`".

### Negative / Risks

- No playable `bcd` anywhere in the project.
- The docs describe the table's format and history, not its 256
  values; anyone who needs them reads upstream `bcd.c:87-120`.
- `about.md` captioned `03-long` as "a 48-character line showing the
  full card width"; corrected on 2026-09-26 to say what the capture
  holds, nine one-word cards, one per argument.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.
- Root `AGENTS.md` §5 still uses `bcd` as its reinterpretation example;
  the owner may prefer an example from a program that will be ported.

## Review

Revisit if an educator or museum audience asks for an interactive card
lesson (Option B, most likely at 80 columns); if an encoder bench for
`banner`, `bcd`, `ppt` and `morse` is ever built for other reasons; or
if someone builds one of §5's ideas — in a separate repository, per
`dm-001`.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`manpage.md`](../manpage.md), [`port-ideas.md`](../port-ideas.md),
  [`lineage.md`](../lineage.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [ADR-002 — Porting philosophy](../../../../docs/decisions/002-porting-philosophy.md)
  and root [`AGENTS.md`](../../../../AGENTS.md) §5.
- [`docs/progress.md`](../../../../docs/progress.md).
