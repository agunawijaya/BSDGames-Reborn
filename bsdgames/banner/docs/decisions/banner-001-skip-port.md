# ADR banner-001: Skip the `banner` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `banner` is now played in *Dits & Daws*, copied from /usr/games Reborn into [`bsdgames/morse/ports/reborn/`](../../../morse/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`banner`)

## Context

`banner` prints a message as enormous `#` letters for a line printer.
Mark Horton wrote it, and it shipped in 3BSD in 1980
([README](../../README.md)). It is one C file, `banner.c` (about 1,169
lines), with one documented flag: `-w` scrunches the default
132-column output to a narrower width by skipping rows and columns.
Without arguments it reads one line from standard input
([`manpage.md`](../manpage.md)). The same message always prints the
same banner; there is no state, no randomness and no second turn
([`spec.md`](../spec.md)).

What made it matter is the paper. The man page asks for output "printed
on paper of the appropriate width, with no breaks between pages", and
the captures in [`media/`](../../media/) show why: every letter is
drawn on its side, so the printer's 132 columns carry the letter's
height and the message runs down the unbroken length of the fan-fold.
That was the office "HAPPY BIRTHDAY" sign of the early 1980s
([`about.md`](../about.md)). The other thing worth knowing is inside the
source: the whole alphabet lives in `data_table[]`, about 9 KB indexed
by `asc_ptr[]`, written in a three-command run-length code — `128+n`
repeats the current line, `64+n` ends a glyph, anything else puts a run
of `#` at a column (`banner.c:82-89`,
[`architecture.md`](../architecture.md)). Eleven characters,
`< > [ ] \ ^ _ { } | ~`, were never drawn.

In 2026 "type text, get big text" is everywhere; `banner`'s own
[`lineage.md`](../lineage.md) names `figlet`, `toilet` and the online
ASCII-art generators as its descendants. The first triage (2026-09-25)
scored `banner` High for browser meaning and visual value and Medium for
history, listed `bcd` and `ppt` as its encoder family, and proposed
PORT, grouping it with `bcd`, `ppt` and `morse` as four "text into an
obsolete medium" toys
([port triage](../../../../arcade-hall/docs/port-triage.md)). That
proposal was never accepted.

## Options Considered

### Option A — Faithful port: a terminal-style web page

**Description:** A page with a text field and a width setting that
reproduces `banner` exactly: the same glyph table decoded the same way,
132 columns by default, `-w` scrunching, the same missing characters.
This is what the first triage's PORT proposal would have produced.

**Pros:**
- Small (`progress.md` sizes it XS) and fully pinned down by
  [`spec.md`](../spec.md) and [`test-scenarios.md`](../test-scenarios.md).
- Deterministic, so golden tests against the captures are trivial.

**Cons:**
- 132 columns of monospace do not fit a phone or a narrow window, and
  `-w` is lossy by design: "the smaller it gets, the grainier the
  output".
- The interaction is type once, look, leave; a page adds nothing a
  capture of the output does not already show.
- The fan-fold paper, the reason the letters lie on their side, is the
  one thing a browser tab does not have.

**Suitable when:** the project wants a running copy of every binary for
its own sake.

### Option B — Reinterpretation: a live banner studio

**Description:** The fullest version of
[`port-ideas.md`](../port-ideas.md): live preview while typing, FIGlet
font packs and Unicode block art, rainbow or gradient fills, a scrolling
marquee mode, PNG/SVG export and a `GET /banner?text=HELLO` API.

**Pros:**
- A real, if small, audience: terminal decorators, slide makers, chat
  pranksters.
- Keeps the classic `#` glyphs as the default mode, as port-ideas asks.

**Cons:**
- It is `figlet` with a web front end, entering a crowded field of
  online generators with no hook of its own.
- Font packs and export replace the part that was `banner`'s — the 9 KB
  run-length table — with other people's fonts.
- A product to maintain, not a preservation exhibit.

**Suitable when:** the project sets out to build a text-art tool, which
is not its mission.

### Option C — One encoder bench for `banner`, `bcd`, `ppt` and `morse`

**Description:** The triage's overlap column taken seriously: a single
page that shows one message as giant letters, a punched card, paper
tape and Morse at once — the "full retro toolkit" the sibling docs
suggest ([`bcd` how-to-play](../../../bcd/docs/how-to-play.md),
[`ppt` how-to-play](../../../ppt/docs/how-to-play.md)).

**Pros:**
- Four thin programs make one stronger exhibit; side by side they show
  how differently each medium carries the same text.
- One cabinet instead of four.

**Cons:**
- All four programs are now not planned; the bench would be a new
  product built on four skipped ports.
- `banner` is the odd one out: it draws letters for people to read,
  while the other three encode them for machines.

**Suitable when:** a shared "obsolete media" exhibit is being built
anyway.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Keep the canonical docs as the record, write no port,
and show `banner` in the hall as a glass case holding its own output.

**Pros:**
- The case prints the capture on green-bar paper — the medium `banner`
  was made for, which no web page can honestly imitate.
- The real lesson, an alphabet packed into a run-length code, is
  already taught by [`architecture.md`](../architecture.md) and
  [`lessons.md`](../lessons.md).
- Zero maintenance; porter attention goes to games with a play loop.

**Cons:**
- No running copy in the project; a visitor cannot print their own name.
- Breaks the "port everything" symmetry, as `dm` already did.

**Suitable when:** a program's output says everything and its
interaction adds nothing.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the repo owner's decision of 2026-09-26, taken after seeing the
Arcade Hall: *"saya pikir ada beberapa items yang tidak akan di-porting,
masuk sebagai museum artifact saja seperti dm"* ("I think some items
will not be ported, and go in as museum artifacts only, like dm").

The triage scores would have allowed a port, and this ADR does not
pretend otherwise: `banner` is visual and nothing in it needs Unix. But
what a visitor can *do* with it is type once and look, and what is
worth *seeing* is a strip of fan-fold paper with a word running down
it — which the hall's glass case shows from the program's own capture.
The idea worth teaching is the 1980 run-length glyph table, and it
lives in the source and the canonical docs. A faithful page hides that
table behind a text box; a modern studio would replace it with FIGlet
fonts and then compete with `figlet` itself.

## Consequences

### Positive

- The canonical docs (`about.md`, `architecture.md`, `lessons.md`,
  `spec.md`, `manpage.md` and the rest) stay and remain the record.
- The Arcade Hall shows `banner` as a glass case in the Display Toys row, with its `media/*.txt` output printed inside and a
  plaque linking to this ADR.
- `docs/progress.md` marks it "Docs-only; port skipped by ADR
  `banner-001`".

### Negative / Risks

- No playable `banner` anywhere in the project.
- The captures are tall (`03-words.txt` is 321 lines at 132 columns);
  a case can show only part of a long banner legibly.
- The record said undefined characters print as blank space; the
  program refuses the whole message and exits 1 (`banner.c:1106-1114`).
  Corrected 2026-09-26 in `spec.md`, `how-to-play.md` and
  `test-scenarios.md`, together with the description of the
  undocumented `-d`/`-t` flags.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if an encoder bench (Option C) is ever built for other reasons,
in which case `banner` rides along; if the hall wants to print a
visitor's own message on its green-bar paper (a hall feature, amending
ADR-007, not a port); or if the project's audience shifts toward
lessons on data encoding, where the glyph table decoding live would
teach something the docs cannot.

## References

- Game docs: [`README`](../../README.md), [`about.md`](../about.md),
  [`architecture.md`](../architecture.md), [`lessons.md`](../lessons.md),
  [`manpage.md`](../manpage.md), [`port-ideas.md`](../port-ideas.md),
  [`lineage.md`](../lineage.md), [`media/`](../../media/).
- Precedent: [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md).
- [Port triage](../../../../arcade-hall/docs/port-triage.md) — the plaque
  reason and the first triage's proposal.
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md).
- [`docs/progress.md`](../../../../docs/progress.md).
