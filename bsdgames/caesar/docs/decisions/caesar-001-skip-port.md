# ADR caesar-001: Skip the `caesar` port — a museum piece in the Arcade Hall

- **Status:** Superseded (2027-01-01) — `caesar` is now played in *Dits & Daws*, copied from /usr/games Reborn into [`bsdgames/morse/ports/reborn/`](../../../morse/ports/reborn/). Kept for the record.
- **Date:** 2026-09-26
- **Deciders:** repo owner
- **Scope:** Per-game override (`caesar`)

## Context

`caesar` is a stdin-to-stdout filter that decrypts Caesar ciphers. Run bare, it
counts the letters of its input, tries all 26 rotations against a table of English
letter frequencies, and prints the best fit. Given a number (`caesar 13`), it
applies that rotation. It was also installed as `rot13`. Stan King and John
Eldridge wrote it, using an algorithm suggested by Bob Morris, and it derives from
software contributed to Berkeley by Rick Adams. The source header dates it 1989
and the man page 1993 ([`about.md`](../about.md)).

Its everyday job came from USENET, where spoilers and jokes were posted rotated by
13, as were some `fortune` databases; the man page ends on that note. Beneath the
job is real cryptanalysis: 161 lines of C that log-scale a frequency table and
pick the rotation with the largest dot product against the observed counts
(`caesar.c:103-135`, taught in [`lessons.md`](../lessons.md)).

A port is hard to justify in 2026. The program has no state, no screen and no
loop. Its interface *is* the Unix pipe, and a browser tab has none (the triage
scored Unix dependence *Partial*, browser and visual value *Medium*). Richer
modern tools exist: [`lineage.md`](../lineage.md) sends readers to CyberChef and
dcode.fr. The part worth keeping, frequency analysis as a dot product, is already
taught line by line in the canonical docs.

## Options Considered

### Option A — Faithful port (a terminal-style web page)

**Description:** A `classic-web` page with a stdin box and a rotation field. Its
output matches the original's exactly, short-input guesses included.

**Pros:**
- Keeps the "port everything" symmetry.
- Small: the contract is [`spec.md`](../spec.md) plus four test scenarios.

**Cons:**
- A text box is not a pipe. With no `fortune` or news feed upstream, it shows a
  transform, not a use.
- It would be the web's least capable ROT13 page, and retyping the dot product in
  JavaScript teaches nothing new.

**Suitable when:** the project wants every program runnable for its own sake.

### Option B — Reinterpret as a ranked-rotation web decoder

**Description:** The strongest idea in [`port-ideas.md`](../port-ideas.md). You
paste ciphertext and see all 26 rotations ranked by score, with a confidence
meter and live preview. Bigram scoring and other languages could follow.

**Pros:**
- Shows the hidden step: the 26 scores the C code discards become the interface.
- Could double as a classroom demo of frequency analysis.

**Cons:**
- Bigram and per-language scoring replace the algorithm that makes the original
  worth studying. The result is a new decoder inspired by `caesar`.
- It competes with CyberChef and dcode.fr with nothing distinctive but the name.

**Suitable when:** someone builds a cryptography teaching tool as its own project.

### Option C — Terminal Toybox bundle (first triage, 2026-09-25)

**Description:** One small shell cabinet where nine stream utilities run and pipe
into one another: `caesar`, `countmail`, `factor`, `number`, `pig`, `primes`,
`random`, `wargames` and `wtf`.

**Pros:**
- The only option that restores `caesar`'s real context, the pipeline.
- One cabinet instead of nine thin ports.

**Cons:**
- It needs a shell and nine re-implementations: a new product whose star is the
  shell. Its best pipe, `fortune | caesar 13`, needs `fortune`, which became a
  museum piece the same day.
- The owner never accepted it; the 2026-09-26 decision superseded it.

**Suitable when:** the hall wants a Unix-shell exhibit for its own sake.

### Option D — Skip the port; a museum piece in the Arcade Hall

**Description:** Write no port, and keep the canonical docs as the record. The
hall shows a lit glass case holding the original's own output from `media/`, with
a brass plaque giving the reason.

**Pros:**
- Shows the real program, including how it fails (see Decision).
- No code to maintain, and the same treatment as `dm`.

**Cons:**
- Visitors cannot feed it their own ciphertext in the hall.
- Breaks the "every program gets a port" symmetry.

**Suitable when:** a program's value is its idea and its code, not an experience
a browser can deliver.

## Decision

**We chose Option D — skip the port; the program is a museum piece.**

This is the owner's decision of 2026-09-26, made after seeing the hall: *"saya
pikir ada beberapa items yang tidak akan di-porting, masuk sebagai museum artifact
saja seperti dm"* ("I think some items will not be ported, and go in as museum
artifacts only, like dm"). Sixteen programs were decided together. This ADR
records the decision in `caesar`'s own folder, as
[ADR dm-001](../../../dm/docs/decisions/dm-001-skip-port.md) did for `dm`.

The decision fits what `caesar` is. Its value is compact C: a cryptographer's idea
reduced to a log-scaled table and a 26-way dot product, best learned from
`caesar.c` and [`lessons.md`](../lessons.md). A port either adds nothing to that
(a faithful text box) or replaces it (a bigram decoder competing with CyberChef).
The one option that restores its pipeline, the Terminal Toybox, is really a shell
project wearing `caesar`'s name.

The glass case is also more honest than a port. Its first capture,
[`media/01-start.txt`](../../media/01-start.txt), is the original run on
`Khoor Zruog`. It answers `Ebiil Tloia`, not `Hello World`, because ten letters
are too few for frequency analysis. That is the "short inputs" bug listed in
[`about.md`](../about.md). The other captures show `caesar 13` working; together they
show the trick and its limit, straight from the original binary.

## Consequences

### Positive

- The canonical docs in `bsdgames/caesar/docs/` stay and remain the record of the
  program. [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been.
- The Arcade Hall shows `caesar` as a glass case in the Cryptography / Text Toys
  row. The case holds its first `media/*.txt` capture, and the plaque links
  to this ADR.

### Negative / Risks

- No one can run `caesar` on their own text in the hall. The real program is one
  `bsdgames` install away on Linux or WSL, which is how the captures were made.
- The case opens on a wrong decryption, which a visitor may take for a broken
  exhibit. [`how-to-play.md`](../how-to-play.md) and test scenario T-02 used to
  claim `Khoor Zruog` auto-decodes to `Hello World`. They were corrected on
  2026-09-26 to show the original's real answer and why it happens.

### Follow-on Work

- No `ports/` folder is planned; none is created.
- [`port-ideas.md`](../port-ideas.md) is kept as the record of what a
  port could have been; [`diff-log.md`](../diff-log.md) likewise.
- [`docs/progress.md`](../../../../docs/progress.md), the game
  [README](../../README.md) and [`AGENTS.md`](../../AGENTS.md) record
  this decision and link here.

## Review

Revisit if a contributor proposes an exhibit that *animates* the original scoring
(the 1989 table, the 26 dot products, the winner), showing the algorithm instead
of replacing it. Also revisit if the hall gains a real shell where filters pipe
into one another (Option C by another name), or if the owner reverses the
2026-09-26 decision.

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
- Upstream: <https://github.com/vattam/BSDGames/tree/master/caesar>.
