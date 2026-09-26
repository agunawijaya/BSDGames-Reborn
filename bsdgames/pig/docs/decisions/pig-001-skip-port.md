# ADR pig-001: Skip the `pig` port — a museum piece in the Arcade Hall

- **Status:** Accepted
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`pig`)

## Context

`pig` reads standard input and writes it back in Pig Latin. A word that starts
with a consonant moves its leading consonants to the end and adds `ay`; a word
that starts with a vowel adds `way`. `qu` moves as one unit, an all-caps word gets
an upper-case suffix, and a title-case word stays title-case. It takes no flags
and no options. It is 142 lines of C, credited to the Regents of the University
of California; the source header is dated 1992 and the man page 1993
([`about.md`](../about.md)).

The joke lives in the man page, which is written entirely in Pig Latin. Its NAME
line reads "eformatray inputway asway Igpay Atinlay", and its description ends
deadpan: "Usefulway orfay eneratinggay onthlymay eportsray." (`pig.6`;
[`manpage.md`](../manpage.md) renders the description in English).
The lesson lives in the code. It is a streaming word parser: letters accumulate
in a 1024-byte buffer, any non-letter flushes the word and is printed verbatim,
and a word that overflows the buffer stops the program with
`ate too much!` (`pig.c:80-92`). [`lessons.md`](../lessons.md) calls this the
Unix filter pattern in miniature.

A port has little to stand on in 2026. The hall's triage scored `pig` *Low* for
interactive and visual value and *Low* for historical value, and its plaque says
simply: "A Pig Latin text filter with no play loop." There is no state between
words, no score, and no choice beyond what to type. The live web translator that
[`port-ideas.md`](../port-ideas.md) sketches is a commodity; [`lineage.md`](../lineage.md)
points readers to the many "Igpay Atinlay translators online".

## Options Considered

### Option A — Faithful port (a terminal-style web page)

**Description:** A `classic-web` page with a text box that prints exactly what
`pig` would, including the `qu` rule, the case rules and the `ate too much!`
error.

**Pros:**
- Keeps the "port everything" symmetry.
- Trivial to build and to test against [`spec.md`](../spec.md).

**Cons:**
- A text box that rewrites your sentence once is a one-second toy with nothing
  to return to.
- The interesting part, the streaming parser, is invisible in a browser, which
  hands the whole string over at once.

**Suitable when:** the project wants every program runnable for its own sake.

### Option B — Reinterpret as a live translator web page

**Description:** The strongest direction in [`port-ideas.md`](../port-ideas.md):
translate as you type, with a copy button, reverse translation from Pig Latin to
English, and speech output "for laughs".

**Pros:**
- Friendlier than the filter, and reverse translation is a genuinely new
  feature.
- Speech output gives the joke a voice.

**Cons:**
- Each addition is a new feature, not `pig`, and each would need its own ADR
  (port-ideas marks reverse translation and dialects "Needs ADR").
- It becomes the Nth online Pig Latin translator, with nothing distinctive but
  the BSD name.

**Suitable when:** someone wants a novelty translator as its own project.

### Option C — Terminal Toybox bundle (first triage, 2026-09-25)

**Description:** One small shell cabinet where nine stream utilities run and pipe
into one another: `caesar`, `countmail`, `factor`, `number`, `pig`, `primes`,
`random`, `wargames` and `wtf`. `pig` would at last have files to chew on.

**Pros:**
- Restores the setting where `pig` is funniest: a real report piped through it.
- One cabinet instead of nine thin ports.

**Cons:**
- It needs a shell and nine re-implementations. That is a new product whose star
  is the shell, and `pig` would be its smallest guest.
- The owner never accepted it; the 2026-09-26 decision superseded it.

**Suitable when:** the hall wants a Unix-shell exhibit for its own sake.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Write no port, and keep the canonical docs as the record. The
hall shows a lit glass case holding the original's own output from `media/`, with
a brass plaque giving the reason.

**Pros:**
- Three captures show everything `pig` does, the man page's own joke included.
- No code to maintain, and the same treatment as `dm`.

**Cons:**
- Visitors cannot translate their own sentences in the hall.
- Breaks the "every program gets a port" symmetry.

**Suitable when:** a program has no play loop and its output says all there is to
say.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the owner's decision of 2026-09-26, made after seeing the hall: *"saya
pikir ada beberapa items yang tidak akan di-porting, masuk sebagai museum artifact
saja seperti dm"* ("I think some items will not be ported, and go in as museum
artifacts only, like dm"). Sixteen programs were decided together. This ADR
records the decision in `pig`'s own folder, as
[ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) did for `dm`.

For `pig` there is nothing to play and little to lose. The program is a joke with
good manners: a few rules, applied carefully, to whatever text arrives. The care
(the `qu` cluster, case-aware suffixes, bounded memory) is what
[`lessons.md`](../lessons.md) and [`spec.md`](../spec.md) teach from `pig.c`. A
faithful port would hide that care behind a text box, and a live translator would
bury it among many others. The Terminal Toybox would give `pig` a pipe, but only
by building a shell around a 142-line guest.

The captures, by contrast, tell the story completely. The case holds the
first, `Ellohay orldway` ([`media/01-start.txt`](../../media/01-start.txt)).
[`media/02-midgame.txt`](../../media/02-midgame.txt) shows the `qu` rule at work
(`Ethay ickquay ownbray oxfay`). [`media/03-gameover.txt`](../../media/03-gameover.txt)
is the man page's punchline run through the program itself:
`Usefulway orfay eneratinggay onthlymay eportsray.` That is word for word the
line the man page prints.

## Consequences

### Positive

- The canonical docs in `bsdgames/pig/docs/` stay and remain the record of the
  program. [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been.
- The Arcade Hall shows `pig` as a glass case in the Cryptography / Text Toys
  row. The case holds its first `media/*.txt` capture, and the plaque links
  to this ADR.

### Negative / Risks

- No one can pig-latinise their own text in the hall. The upstream source still
  builds, which is how the captures were made.
- [`how-to-play.md`](../how-to-play.md) showed `echo "Hello world" | pig` printing
  `elloHay orldway`. The original prints `Ellohay orldway`
  ([`media/01-start.txt`](../../media/01-start.txt)), as the case rules in
  `spec.md` predict. The example was corrected on 2026-09-26.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if the hall gains a real shell where filters pipe into one another
(Option C by another name); `pig` is at its best there. Also revisit if a
contributor proposes a direction with a genuine play loop, such as the
"translate and send" messaging toy [`port-ideas.md`](../port-ideas.md) mentions,
and can show it is more than a translator with a chat box. Or if the owner
reverses the 2026-09-26 decision.

## References

- [`about.md`](../about.md), [`architecture.md`](../architecture.md),
  [`lessons.md`](../lessons.md), [`spec.md`](../spec.md),
  [`manpage.md`](../manpage.md), [`lineage.md`](../lineage.md),
  [`port-ideas.md`](../port-ideas.md).
- [`media/`](../../media/), captured by
  [`capture-screenshots.sh`](../../../../docs/scripts/capture-screenshots.sh).
- [ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) — the precedent.
- [`port-triage.md`](../../../../arcade-hall/docs/port-triage.md) — scores, plaque
  reason, owner's decision (§4).
- [ADR-007 — BSD Arcade Hall](../../../../docs/decisions/007-arcade-hall.md);
  [`docs/progress.md`](../../../../docs/progress.md).
- Upstream: <https://github.com/vattam/BSDGames/tree/master/pig>.
