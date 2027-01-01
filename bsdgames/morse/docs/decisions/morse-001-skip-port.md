# ADR morse-001: Skip the `morse` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `morse` is now played in *Dits & Daws*, copied from /usr/games Reborn into [`bsdgames/morse/ports/reborn/`](../../../morse/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`morse`)

## Context

`morse` translates text into International Morse code and back. Letters, digits
and a dozen punctuation marks live in three small tables (`alph[]`, `digit[]`,
`other[]`, `morse.c:52-111`). The same tables serve both directions: `-d` decodes,
and an unknown token decodes as `x`. Every encoded message ends with the SK
prosign `...-.-`, "end of contact". It is 266 lines of C. The source header
credits the Regents of the University of California and dates it 1988. BSDGames
ships no man page for it; NetBSD's `morse.6` fills the gap
([`about.md`](../about.md), [`manpage.md`](../manpage.md)).

It belonged in the bundle because, as [`about.md`](../about.md) notes, many 1980s
Unix users were also amateur radio operators. The code is a lookup table plus a
small decoding state machine, and [`lessons.md`](../lessons.md) teaches it as the
model lookup-table problem. What it prints is text. By default each character
becomes a line of spoken `dit`/`daw`; `-s` switches to literal dots and dashes
(`show()`, `morse.c:257-266`). The captures show both: `01-start` is
`printf 'SOS\n' | morse` and `02-midgame` is the same run with `-s`.

`morse` is the strongest case for a port among the text toys. The hall's triage
scored it *High* for browser meaning and *High* for interactive and visual value,
with no Unix dependence. The first triage proposed a PORT for it. But what earned
those scores (sound, a flashing lamp, a trainer) is something the BSD program
never did. [`spec.md`](../spec.md) lists sound output as out of scope, and
[`lineage.md`](../lineage.md) points to trainers that already do it: LCWO.net and
Morse Mania.

## Options Considered

### Option A — Faithful port (a terminal-style web page)

**Description:** A `classic-web` page that encodes and decodes exactly as the
original does: `dit`/`daw` by default, dots and dashes with `-s`, the SK stamp,
and `x` for noise.

**Pros:**
- Keeps the "port everything" symmetry. The contract is small and
  well-specified.
- Shows the SK convention to anyone who types a message.

**Cons:**
- Silent, text-only Morse in a browser is the least interesting form of the
  code. The page would sit beside countless encoders.
- Adds nothing that the capture and [`lessons.md`](../lessons.md) do not already
  show.

**Suitable when:** the project wants every program runnable for its own sake.

### Option B — Reinterpret as a Morse trainer with sound and light

**Description:** The strongest idea in [`port-ideas.md`](../port-ideas.md): audio
playback at adjustable WPM, a flashing-light view, WAV export, and a Koch-method
trainer that teaches the code interactively.

**Pros:**
- A real play loop and a real skill to learn, which the original lacks.
- Uses exactly the browser strengths the triage scored *High*.

**Cons:**
- Everything it adds is Morse, not `morse`. The program's own contribution
  shrinks to a table any trainer already has.
- It enters a field of mature, dedicated trainers and radio software, with
  nothing distinctive but the BSD name.

**Suitable when:** someone builds a Morse trainer as its own project.

### Option C — Port as one of four "obsolete media" toys (first triage, 2026-09-25)

**Description:** The first triage proposed PORT for `morse` alongside `bcd`,
`ppt` and `banner`, four toys that turn text into an obsolete medium (punched
card, paper tape, line-printer fan-fold, Morse code), with a shared look.

**Pros:**
- Keeps `morse.c`'s behaviour and presents its output as the medium itself.
- Four small ports share one design and one set of effects.

**Cons:**
- `bcd`, `ppt` and `banner` became museum pieces in the same decision, so the
  family is gone and `morse` would carry the design alone.
- A few seconds of beeps per message is a spectacle, not a play loop.
- The owner never accepted it; the 2026-09-26 decision superseded it.

**Suitable when:** the encoder family is reopened as a whole.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Write no port, and keep the canonical docs as the record. The
hall shows a lit glass case holding the original's own output from `media/`, with
a brass plaque giving the reason.

**Pros:**
- The capture shows what the program actually prints, which the docs get wrong
  (see Decision).
- No code to maintain, and the same treatment as `dm`.

**Cons:**
- The one program in its zone that could have made sound stays silent.
- Breaks the "every program gets a port" symmetry.

**Suitable when:** what a program contributes is a table and a convention that
text shows completely.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the owner's decision of 2026-09-26, made after seeing the hall: *"saya
pikir ada beberapa items yang tidak akan di-porting, masuk sebagai museum artifact
saja seperti dm"* ("I think some items will not be ported, and go in as museum
artifacts only, like dm"). It overrides the first triage's PORT proposal. This
ADR records it in `morse`'s own folder, as
[ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) did for `dm`.

The decision holds despite the high triage scores. `morse` contributes two
things: tables that serve both directions, and the habit of stamping SK on every
transmission. Both are fully visible in a text capture and explained in
[`lessons.md`](../lessons.md). Every port direction that would use a browser well
adds features the 1988 program never had. That makes it a Morse app, and, as
`dm-001` argued of its own reinterpretations, such an app belongs in its own
project. The first triage's family argument also ended on 2026-09-26, when the
other three "obsolete media" toys became museum pieces too.

The glass case also brought a correction. It holds the original's real output (a
column of `dit dit dit` / `daw daw daw`, then SK as `dit dit dit daw dit daw`).
That output showed that [`about.md`](../about.md), [`spec.md`](../spec.md),
[`how-to-play.md`](../how-to-play.md), [`manpage.md`](../manpage.md) and
[`test-scenarios.md`](../test-scenarios.md) all described `-s` backwards. They were
corrected from `morse.c` on 2026-09-26.

## Consequences

### Positive

- The canonical docs in `bsdgames/morse/docs/` stay and remain the record of the
  program. [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been.
- The Arcade Hall shows `morse` as a glass case in the Cryptography / Text Toys
  row. The case holds its first `media/*.txt` capture (the spoken form;
  the `-s` form and the `-d` decode are the other two), and the plaque
  links to this ADR.

### Negative / Risks

- Morse is sound. A silent glass case under-sells the one text toy the triage
  thought could shine in a browser.
- The canonical docs described the `-s` flag backwards. They were corrected on
  2026-09-26, so a visitor who opens `how-to-play.md` from the case now reads
  the behaviour the case shows.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if `bcd`, `ppt` or `banner` is reopened for a port: the family argument
returns, and `morse` should be weighed with them. Also revisit if a contributor
offers a port that keeps the original tables, the `-d`/`-s` semantics and the SK
stamp exactly, and adds sound only as a rendering of that output. Otherwise, the
owner's reversal is the only trigger.

## References

- [`about.md`](../about.md), [`architecture.md`](../architecture.md),
  [`lessons.md`](../lessons.md), [`spec.md`](../spec.md),
  [`lineage.md`](../lineage.md), [`port-ideas.md`](../port-ideas.md).
- [`media/`](../../media/), captured by
  [`capture-screenshots.sh`](../../../../docs/scripts/capture-screenshots.sh).
- [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) — the precedent.
- [`port-triage.md`](../../../../arcade-hall/docs/port-triage.md) — scores, plaque
  reason, owner's decision (§4).
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md);
  [`docs/progress.md`](../../../../docs/progress.md).
- Upstream: <https://github.com/vattam/BSDGames/tree/master/morse>.
